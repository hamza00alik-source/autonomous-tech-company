export interface ResearchSource { title: string; url: string; snippet: string; }
export interface ResearchReport { query: string; retrievedAt: string; sources: ResearchSource[]; }

/** Live public-source search using Wikimedia's documented public API. No key or paid fallback. */
export async function researchPublicWeb(query: string, options: { limit?: number; timeoutMs?: number; fetcher?: typeof fetch } = {}): Promise<ResearchReport> {
  const q = query.trim();
  if (q.length < 2 || q.length > 240) throw new Error("Research query must be 2–240 characters");
  const limit = Math.min(10, Math.max(1, Math.floor(options.limit ?? 5)));
  const timeoutMs = Math.min(20_000, Math.max(1_000, options.timeoutMs ?? 10_000));
  const fetcher = options.fetcher ?? fetch;
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({ action: "query", list: "search", srsearch: q, srlimit: String(limit), format: "json", origin: "*" }).toString();
  const response = await fetcher(url, { headers: { accept: "application/json", "user-agent": "AIIT-Research/0.1 (public-source research)" }, signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error("Public research request failed with HTTP " + response.status);
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object") throw new Error("Research provider returned invalid JSON");
  const search = (payload as { query?: { search?: Array<{ title?: string; snippet?: string; pageid?: number }> } }).query?.search ?? [];
  const sources = search.filter(x => typeof x.title === "string" && Number.isSafeInteger(x.pageid)).map(x => ({
    title: x.title!, url: "https://en.wikipedia.org/?curid=" + x.pageid,
    snippet: (x.snippet ?? "").replace(/<[^>]*>/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
  }));
  return { query: q, retrievedAt: new Date().toISOString(), sources };
}
