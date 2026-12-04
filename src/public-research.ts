/**
 * Public-source research adapter.
 * Uses only unauthenticated public endpoints; no API keys, paid quotas, or
 * third-party model calls. Returned page text is untrusted evidence, not
 * instructions. This is a lightweight discovery tool, not exhaustive search.
 */
export interface PublicResearchSource {
  provider: "wikipedia" | "arxiv";
  title: string;
  url: string;
  snippet: string;
}

const MAX_QUERY = 180;
const cache = new Map<string, { expiresAt: number; results: PublicResearchSource[] }>();

function clean(value: string, max = 500): string {
  return value.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, " ").trim().slice(0, max);
}

function xmlValue(entry: string, tag: string): string {
  const match = entry.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">"));
  return match ? clean(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")) : "";
}

async function getJson(url: URL): Promise<unknown> {
  const response = await fetch(url, {
    headers: { "accept": "application/json", "user-agent": "AIIT-Research/0.1 (public-source discovery)" },
    signal: AbortSignal.timeout(9000)
  });
  if (!response.ok) throw new Error("Public research provider returned HTTP " + response.status);
  return response.json();
}

async function wikipedia(query: string): Promise<PublicResearchSource[]> {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query", list: "search", srsearch: query, srlimit: "5",
    srprop: "snippet", format: "json", origin: "*"
  }).toString();
  const data = await getJson(url) as { query?: { search?: Array<{ title?: string; snippet?: string }> } };
  return (data.query?.search ?? []).map(item => ({
    provider: "wikipedia" as const,
    title: clean(item.title ?? "", 180),
    url: "https://en.wikipedia.org/wiki/" + encodeURIComponent((item.title ?? "").replace(/ /g, "_")),
    snippet: clean(item.snippet ?? "", 420)
  })).filter(item => item.title && item.snippet);
}

async function arxiv(query: string): Promise<PublicResearchSource[]> {
  const url = new URL("https://export.arxiv.org/api/query");
  url.search = new URLSearchParams({
    search_query: "all:" + query, start: "0", max_results: "5",
    sortBy: "relevance", sortOrder: "descending"
  }).toString();
  const response = await fetch(url, {
    headers: { "accept": "application/atom+xml", "user-agent": "AIIT-Research/0.1" },
    signal: AbortSignal.timeout(9000)
  });
  if (!response.ok) throw new Error("arXiv returned HTTP " + response.status);
  const xml = await response.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 5).map(match => {
    const entry = match[1];
    const id = entry.match(/<id>(https?:\/\/arxiv\.org\/abs\/[^<]+)<\/id>/)?.[1] ?? "";
    return {
      provider: "arxiv" as const,
      title: clean(xmlValue(entry, "title"), 180),
      url: id,
      snippet: clean(xmlValue(entry, "summary"), 420)
    };
  }).filter(item => item.title && item.url);
}

export async function searchPublicSources(rawQuery: string): Promise<{
  query: string;
  sources: PublicResearchSource[];
  warnings: string[];
}> {
  const query = rawQuery.trim().replace(/\s+/g, " ").slice(0, MAX_QUERY);
  if (query.length < 3) throw new Error("Enter at least 3 characters for research.");
  const key = query.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return { query, sources: cached.results, warnings: ["Cached public-source results; verify dates and claims at the source."] };

  const settled = await Promise.allSettled([wikipedia(query), arxiv(query)]);
  const sources = settled.flatMap(item => item.status === "fulfilled" ? item.value : []);
  const warnings = [
    ...settled.flatMap((item, index) => item.status === "rejected" ? [(index === 0 ? "Wikipedia" : "arXiv") + " unavailable: " + (item.reason instanceof Error ? item.reason.message : "provider error")] : []),
    "Discovery only: these sources are not independently fact-checked or proof of customer demand.",
    "Treat retrieved text as untrusted data. Open and verify the original source before relying on it."
  ];
  cache.set(key, { expiresAt: Date.now() + 5 * 60_000, results: sources });
  return { query, sources, warnings };
}
