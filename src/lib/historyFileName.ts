/**
 * The name a saved home history gets. The download is the browser's print-to-PDF,
 * which names the file after the page title, so this is also the history page's title:
 * "Your home history - 123 Willow St, San José CA 95125".
 * Characters a file name can't hold (/ \ : * ? " < > |) become spaces.
 */
export function historyFileName(street: string, zip: string): string {
  const place = street
    .trim()
    .replace(/[/\\:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|\s)([a-z])/g, (_, s: string, c: string) => s + c.toUpperCase());
  const z = /^\d{5}$/.test(zip.trim()) ? ` ${zip.trim()}` : "";
  return place ? `Haleo - Your home history - ${place}, San José CA${z}` : "Haleo - Your home history";
}
