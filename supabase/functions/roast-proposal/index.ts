// Remodel Roast — anonymous, fun, viral. Reuses analyze-pricing under the hood,
// then asks the LLM to produce a brutally-honest, color-coded JSON roast.

import { aiFetch } from "../_shared/ai.ts";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { article, quoteVerdict, type QuoteTerms } from "../_shared/quoteVerdict.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const RequestSchema = z.object({
  fileBase64: z.string().min(1),
  fileName: z.string().min(1),
  fileType: z.string().min(1),
});

// The terms, read from the document itself: payment steps, what's left out, and
// clauses worth changing. The four-part verdict is decided from these in code
// (_shared/quoteVerdict.ts), not by the model.
async function extractTerms(fileBase64: string, fileName: string, apiKey: string): Promise<QuoteTerms | null> {
  const content: any[] = [
    {
      type: "text",
      text: `Read this contractor quote or contract (${fileName}) for a California homeowner. Pull out only what the document actually says. Never guess.
- payments: every payment step in order, as a percent of the total (convert dollar amounts). beforeWork is true for anything due at signing, on a start date, at mobilization or on demolition day before construction. atFinal is true only for money due at final inspection or final completion.
- excluded: things the quote says it does not include or leaves to the owner (for example "finishes", "permit fees", "structural beams", "electrical panel upgrade"). Short nouns. Empty if none.
- clauses: up to 4 contract clauses that take away the homeowner's protection (waivers of claims, markups on changes without a written price, verbal change orders, arbitration far away, owner pays for contractor delays). quote: the clause's words, under 14 words. why: what it means for the homeowner in one plain sentence. ask: one polite sentence to send the contractor. Empty if none.
- statedTotal and linesTotal: the total the quote states, and the sum of its priced lines, or null if either isn't readable.`,
    },
  ];
  if (/\.(jpg|jpeg|png|webp)$/i.test(fileName)) content.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${fileBase64}` } });
  else if (/\.pdf$/i.test(fileName)) content.push({ type: "image_url", image_url: { url: `data:application/pdf;base64,${fileBase64}` } });
  else {
    try {
      content.push({ type: "text", text: `Document:\n${atob(fileBase64).slice(0, 50000)}` });
    } catch {
      return null;
    }
  }
  const resp = await aiFetch({
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "fast",
      messages: [{ role: "user", content }],
      tools: [
        {
          type: "function",
          function: {
            name: "quote_terms",
            description: "The payment steps, exclusions and risky clauses in a contractor quote",
            parameters: {
              type: "object",
              properties: {
                payments: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: { label: { type: "string" }, percent: { type: "number" }, beforeWork: { type: "boolean" }, atFinal: { type: "boolean" } },
                    required: ["label", "percent", "beforeWork", "atFinal"],
                  },
                },
                excluded: { type: "array", items: { type: "string" } },
                clauses: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: { quote: { type: "string" }, why: { type: "string" }, ask: { type: "string" } },
                    required: ["quote", "why", "ask"],
                  },
                },
                statedTotal: { type: ["number", "null"] },
                linesTotal: { type: ["number", "null"] },
              },
              required: ["payments", "excluded", "clauses"],
            },
          },
        },
      ],
      tool_choice: { type: "function", function: { name: "quote_terms" } },
      temperature: 0,
      max_tokens: 2000,
    }),
  });
  if (!resp.ok) return null;
  try {
    const d = await resp.json();
    const args = d.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    const t = typeof args === "string" ? JSON.parse(args) : args;
    if (!t || !Array.isArray(t.payments)) return null;
    return {
      payments: t.payments.map((p: any) => ({ label: String(p.label ?? ""), percent: Number(p.percent) || 0, beforeWork: !!p.beforeWork, atFinal: !!p.atFinal })),
      excluded: Array.isArray(t.excluded) ? t.excluded.map(String).slice(0, 12) : [],
      clauses: Array.isArray(t.clauses) ? t.clauses.slice(0, 4).map((c: any) => ({ quote: String(c.quote ?? ""), why: String(c.why ?? ""), ask: String(c.ask ?? "") })) : [],
      statedTotal: typeof t.statedTotal === "number" ? t.statedTotal : null,
      linesTotal: typeof t.linesTotal === "number" ? t.linesTotal : null,
    };
  } catch (e) {
    console.error("terms parse failed", e);
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY not configured");

    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Upload a screenshot or PDF of your quote." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // The terms are read alongside the price, so the verdict covers both.
    const termsPromise = extractTerms(parsed.data.fileBase64, parsed.data.fileName, apiKey).catch(() => null);

    // 1. Run the full pricing analysis (extracts line items, builds market range, captures benchmark)
    const pricingResp = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/analyze-pricing`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      },
      body: JSON.stringify(parsed.data),
    });
    if (!pricingResp.ok) {
      const err = await pricingResp.text();
      throw new Error(`Pricing analysis failed: ${err}`);
    }
    const pricing = await pricingResp.json();

    const { extractedProposal, marketRange, proposalAnalysis } = pricing;
    const total = extractedProposal.totalCost;
    const avg = marketRange.average;
    const ratio = total / Math.max(avg, 1);

    // 2. Compute a roast score (0=ripped off, 100=steal)
    // Below market → 80-100, fair → 55-79, above → 30-54, way above → 0-29
    let score: number;
    if (ratio <= 0.85) score = Math.round(85 + Math.min(15, (0.85 - ratio) * 50));
    else if (ratio <= 1.15) score = Math.round(78 - (ratio - 0.85) * 80); // 78 → 54
    else if (ratio <= 1.4) score = Math.round(54 - (ratio - 1.15) * 100); // 54 → 29
    else score = Math.max(1, Math.round(29 - (ratio - 1.4) * 60));
    score = Math.max(1, Math.min(100, score));

    const tier =
      score >= 80 ? { label: "Below market", color: "emerald" }
      : score >= 60 ? { label: "Fair", color: "lime" }
      : score >= 40 ? { label: "A little high", color: "amber" }
      : score >= 20 ? { label: "Notably high", color: "orange" }
      : { label: "Way over", color: "red" };

    // 3. Ask Claude for the roast in Haleo's voice — calm, evidence-led, no theater.
    const lineItemBlock = (extractedProposal.lineItems || [])
      .slice(0, 12)
      .map((li: any) => `- ${li.item}: $${Number(li.cost).toLocaleString()}`)
      .join("\n");

    const roastPrompt = `You are Haleo. You write like a sharp friend who has seen this movie a hundred times. Bold, calm, honest, helpful. You roast PRICES and SCOPE, never people. You back every claim with the actual market range, not adjectives.

VOICE RULES (strict):
- A little wit is allowed in the headline and line verdicts when the numbers earn it. Dry, knowing, never mean. Think "fair, sign it" or "this backsplash is doing too much for $12k". Never cruel, never theatrical.
- Banned words and phrases: "ripped off", "WTF", "yikes", "paranoid", "saint", "criminal", "shady", "scam", "trust me", "honestly", "the truth is", "let's be real", "are they tiling it with gold".
- No emoji. No em dashes. No exclamation marks. No rhetorical questions.
- Cite numbers. When you call a line high or low, say what the local fair range is for that line ("Fair range here is $X to $Y").
- Each sentence under 22 words. Calm cadence, useful payoff.

CONTEXT:
- Project: ${extractedProposal.spaceType} ${extractedProposal.scope}
- Quote total: $${total.toLocaleString()}
- Local fair range: $${marketRange.low.toLocaleString()} to $${marketRange.high.toLocaleString()} (avg $${avg.toLocaleString()})
- Verdict tier: "${tier.label}" (score ${score}/100)
- Line items:
${lineItemBlock || "(no line items extracted, quote was a single number)"}

Return ONLY valid JSON, no markdown, with this exact shape:
{
  "headline": "<6-14 words. Confident verdict with a small wink if earned. Reference the position, not the drama.>",
  "oneLiner": "<25-40 words. Calm summary that names at least one real number from above.>",
  "lineRoasts": [
    { "item": "<line item>", "cost": <number>, "burn": "<one sentence, 12-22 words. Sharp but grounded, citing the local fair range or a comparable.>", "verdict": "fair" | "high" | "low" | "wtf" }
  ],
  "shareCaption": "<60-100 chars, no hashtags. State the score and where it landed in plain English.>",
  "advice": "<2 concrete next steps a homeowner can do this week. One short sentence each, separated by a period.>"
}

Verdict rules:
- "fair" if within local fair range.
- "low" if below local fair range.
- "high" if above the fair range by up to 30%.
- "wtf" only if above the fair range by more than 30%.

Generate 3 to 5 lineRoasts, picking the items that move the score most. If no line items, return lineRoasts: [] and put analysis in oneLiner. Never name the contractor.`;

    const roastResp = await aiFetch({
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "fast",
        messages: [
          { role: "system", content: "You are Haleo. Calm, sharp, evidence-led. Output ONLY valid JSON." },
          { role: "user", content: roastPrompt },
        ],
        temperature: 0.6,
        max_tokens: 1200,
      }),
    });

    let roast = {
      headline: `${tier.label} for ${article(String(extractedProposal.spaceType ?? ""))} ${extractedProposal.spaceType} ${extractedProposal.scope}.`,
      oneLiner: `Your $${total.toLocaleString()} quote lands in the ${tier.label.toLowerCase()} band. Local fair range for this scope is $${marketRange.low.toLocaleString()} to $${marketRange.high.toLocaleString()}.`,
      lineRoasts: [] as any[],
      shareCaption: `My contractor quote scored ${score}/100 on Haleo. ${tier.label}.`,
      advice: "Get two more itemized bids on the same scope. Ask your contractor to walk through any line above the local fair range.",
    };

    if (roastResp.ok) {
      try {
        const d = await roastResp.json();
        const raw = d.choices?.[0]?.message?.content || "";
        const cleaned = raw.replace(/```(?:json)?/g, "").trim();
        const s = cleaned.indexOf("{");
        const e = cleaned.lastIndexOf("}");
        if (s >= 0 && e > s) {
          roast = { ...roast, ...JSON.parse(cleaned.slice(s, e + 1)) };
        }
      } catch (e) { console.error("Roast parse failed:", e); }
    }

    const terms = await termsPromise;
    const verdict = quoteVerdict({ total, low: marketRange.low, high: marketRange.high }, terms);

    return new Response(JSON.stringify({
      verdict,
      terms,
      score,
      tier,
      roast,
      summary: {
        contractor: "Anonymous Contractor",
        spaceType: extractedProposal.spaceType,
        scope: extractedProposal.scope,
        total,
        marketLow: marketRange.low,
        marketHigh: marketRange.high,
        marketAverage: avg,
        ratio: Math.round(ratio * 100),
        percentileRank: proposalAnalysis.percentileRank,
        zipCode: extractedProposal.zipCode,
      },
      lineItems: extractedProposal.lineItems || [],
      sources: pricing.sources || [],
      comparableProjects: pricing.comparableProjects || [],
      confidence: pricing.confidence,
      // Full pricing payload so the audit page can pick up without re-uploading.
      pricing,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("roast-proposal error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
