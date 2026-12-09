// A small Stripe client for the edge functions: no SDK, just fetch and Web
// Crypto, so it runs the same in Deno (Supabase) and in the tests (Node).
//   stripe(key)               → call any Stripe API endpoint with form params
//   verifyStripeSignature(...) → check a webhook really came from Stripe
// Keys are passed in, never read here: Deno.env stays in the functions.

export type StripeParams = Record<string, unknown>;

/** Stripe wants nested form fields: line_items[0][price]=…, metadata[kind]=… */
export function formEncode(params: StripeParams, prefix = ""): string {
  const parts: string[] = [];
  const add = (key: string, value: unknown) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) value.forEach((v, i) => add(`${key}[${i}]`, v));
    else if (typeof value === "object") for (const [k, v] of Object.entries(value as Record<string, unknown>)) add(`${key}[${k}]`, v);
    else parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  };
  for (const [k, v] of Object.entries(params)) add(prefix ? `${prefix}[${k}]` : k, v);
  return parts.join("&");
}

export class StripeError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

// Prices change rarely: keep each lookup for ten minutes, so a checkout makes one less round trip to Stripe.
type Price = { id: string; unit_amount: number | null; recurring: unknown };
const prices = new Map<string, { at: number; price: Price }>();
const PRICE_TTL = 10 * 60 * 1000;

export function stripe(secretKey: string, fetchImpl: typeof fetch = fetch) {
  const call = async <T = Record<string, unknown>>(method: "GET" | "POST" | "DELETE", path: string, params: StripeParams = {}, idempotencyKey?: string): Promise<T> => {
    const body = formEncode(params);
    const url = `https://api.stripe.com/v1/${path}${method === "GET" && body ? `?${body}` : ""}`;
    const res = await fetchImpl(url, {
      method,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: method === "GET" ? undefined : body,
    });
    const json = (await res.json()) as { error?: { message?: string; code?: string } } & T;
    if (!res.ok) throw new StripeError(json.error?.message ?? `Stripe ${res.status}`, res.status, json.error?.code);
    return json;
  };

  return {
    call,
    /** The active price for a lookup key ("home_report_v1"), so no price IDs live in config. */
    async priceFor(lookupKey: string): Promise<Price> {
      const k = `${secretKey.slice(-8)}:${lookupKey}`;
      const hit = prices.get(k);
      if (hit && Date.now() - hit.at < PRICE_TTL) return hit.price;
      const list = await call<{ data: Price[] }>("GET", "prices", { lookup_keys: [lookupKey], active: true, limit: 1 });
      const price = list.data[0];
      if (!price) throw new StripeError(`No active Stripe price with lookup key "${lookupKey}". Create it in the Stripe dashboard (docs/billing.md).`, 500);
      prices.set(k, { at: Date.now(), price });
      return price;
    },
  };
}

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** HMAC-SHA256 of `${timestamp}.${payload}`, as Stripe signs it. */
export async function signStripePayload(payload: string, secret: string, timestamp: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(`${timestamp}.${payload}`)));
}

const sameText = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

/**
 * True only if the Stripe-Signature header matches the raw body and is recent.
 * Header: "t=1700000000,v1=abc…,v1=def…". Tolerance guards against replays.
 */
export async function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceSeconds = 300, now = Date.now()): Promise<boolean> {
  if (!header || !secret) return false;
  const fields = header.split(",").map((p) => p.trim().split("="));
  const t = Number(fields.find(([k]) => k === "t")?.[1]);
  const sigs = fields.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!Number.isFinite(t) || !sigs.length) return false;
  if (Math.abs(now / 1000 - t) > toleranceSeconds) return false;
  const expected = await signStripePayload(payload, secret, t);
  return sigs.some((s) => sameText(s, expected));
}
