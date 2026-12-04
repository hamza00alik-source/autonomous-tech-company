export interface LocalModelConfig {
  enabled: boolean;
  baseUrl: string;
  model: string;
  maxOutputTokens: number;
  timeoutMs: number;
}

export interface LocalGenerateOptions {
  dataClass: "public" | "non_confidential" | "confidential";
  systemInstruction?: string;
}

export interface LocalGenerateResult {
  text: string;
  model: string;
  usage: { promptTokens: number; outputTokens: number; totalTokens: number };
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

function validateConfig(config: LocalModelConfig): URL {
  if (!config.enabled) throw new Error("Local model runtime is disabled");
  if (!config.model.trim()) throw new Error("A local model name is required");
  if (!Number.isSafeInteger(config.maxOutputTokens) || config.maxOutputTokens < 1 || config.maxOutputTokens > 4096) {
    throw new Error("maxOutputTokens must be between 1 and 4096");
  }
  if (!Number.isSafeInteger(config.timeoutMs) || config.timeoutMs < 1000 || config.timeoutMs > 300_000) {
    throw new Error("timeoutMs must be between 1000 and 300000");
  }

  let url: URL;
  try {
    url = new URL(config.baseUrl);
  } catch {
    throw new Error("Local model baseUrl must be a valid URL");
  }
  const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  if (url.protocol !== "http:" || !localHosts.has(url.hostname)) {
    throw new Error("Only an HTTP loopback endpoint is allowed; remote model endpoints are blocked");
  }
  if (url.username || url.password) throw new Error("Credentials are not allowed in the local model URL");
  return url;
}

/**
 * OpenAI-compatible llama.cpp server adapter.
 * It calls only a loopback URL, is disabled by default, has no remote fallback,
 * and accepts only public/non-confidential inputs.
 */
export class LocalLlamaCppClient {
  constructor(
    private readonly config: LocalModelConfig,
    private readonly fetcher: FetchLike = fetch
  ) {}

  async generate(prompt: string, options: LocalGenerateOptions): Promise<LocalGenerateResult> {
    const baseUrl = validateConfig(this.config);
    if (options.dataClass !== "public" && options.dataClass !== "non_confidential") {
      throw new Error("Only public or non-confidential prompts are allowed");
    }
    if (!prompt.trim()) throw new Error("Prompt must not be empty");
    if (prompt.length > 12_000) throw new Error("Prompt exceeds the 12,000-character safety limit");
    if (options.systemInstruction && options.systemInstruction.length > 4_000) {
      throw new Error("System instruction exceeds the 4,000-character safety limit");
    }

    const response = await this.fetcher(
      new URL("/v1/chat/completions", baseUrl),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            ...(options.systemInstruction?.trim()
              ? [{ role: "system", content: options.systemInstruction }]
              : []),
            { role: "user", content: prompt }
          ],
          max_tokens: this.config.maxOutputTokens,
          stream: false
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs)
      }
    );

    if (!response.ok) {
      throw new Error(`Local model request failed with HTTP ${response.status}; no retry or remote fallback was attempted`);
    }

    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") throw new Error("Local model returned an invalid response");
    const data = payload as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("Local model returned no text");

    return {
      text,
      model: this.config.model,
      usage: {
        promptTokens: data.usage?.prompt_tokens ?? 0,
        outputTokens: data.usage?.completion_tokens ?? 0,
        totalTokens: data.usage?.total_tokens ?? 0
      }
    };
  }
}
