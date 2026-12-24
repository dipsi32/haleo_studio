// Cloudflare Pages Function for /block: a shared Around the Block link gets a
// preview that names the street, instead of the site-wide one. The page itself
// is the normal app (next()); only the <head> tags change.
//
// /block?street=Zinnia+Ln&zip=95124 → "What's going on around Zinnia Ln"

type Ctx = { request: Request; next: () => Promise<Response> };
type El = { setAttribute: (k: string, v: string) => void; setInnerContent: (s: string) => void };
declare const HTMLRewriter: new () => {
  on: (selector: string, handler: { element: (e: El) => void }) => InstanceType<typeof HTMLRewriter>;
  transform: (r: Response) => Response;
};

export const onRequestGet = async ({ request, next }: Ctx): Promise<Response> => {
  const res = await next();
  if (!(res.headers.get("content-type") ?? "").includes("text/html")) return res;
  const q = new URL(request.url).searchParams;
  const street = (q.get("street") ?? "").replace(/[^\w .#'-]/g, "").replace(/^\d+[A-Za-z]?\s+/, "").trim().slice(0, 60);
  const zip = /^95[01]\d{2}$/.test(q.get("zip") ?? "") ? q.get("zip")! : "";
  const where = street || (zip ? `San José ${zip}` : "you");
  const title = `What's going on around ${where}`;
  const description = `What's proposed nearby, the biggest jobs underway and what's being built on your street, from San José's records${zip ? ` for ${zip}` : ""}. Free, every morning.`;
  const setContent = (content: string) => ({ element: (e: El) => e.setAttribute("content", content) });
  return new HTMLRewriter()
    .on("title", { element: (e) => e.setInnerContent(`${title} · Haleo`) })
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="description"]', setContent(description))
    .on('meta[property="og:description"]', setContent(description))
    .on('meta[name="twitter:description"]', setContent(description))
    .transform(res);
};
