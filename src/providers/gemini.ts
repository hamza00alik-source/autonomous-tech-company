import { CompanyLedger } from "../ledger.js";

export const GEMINI_FREE_MODEL = "gemini-3.1-flash-lite";
const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export interface GeminiFreeConfig {
  enabled: boolean;
  freeTierConfirmed: boolean;
  billingDisabledConfirmed: boolean;
  apiKey: string;
  model: string;
  dailyRequestLimit: number;
  maxOutputTokens: number;
}

export interface GeminiGenerateOptions {
  dataClass: "public" | "non_confidential";
  systemInstruction?: string;
}

export interface GeminiGenerateResult {
  text: string;
  model: string;
  usage: { promptTokens: number; outputTokens: number; totalTokens: number };
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

function validateConfig(config: GeminiFreeConfig): void {
  if (!config.enabled) throw new Error("Gemini adapter is disabled");
  if (!config.freeTierConfirmed || !config.billingDisabledConfirmed) {
    throw new Error("Gemini free-tier and no-billing checks must be explicitly confirmed");
  }
  if (config.model !== GEMINI_FREE_MODEL) {
    throw new Error("Model is not on the reviewed Gemini free-model allowlist");
  }
  if (!config.apiKey.trim()) throw new Error("Gemini API key is missing");
  if (!Number.isSafeInteger(config.dailyRequestLimit) || config.dailyRequestLimit < 1) {
    throw new Error("A verified positive daily request limit is required");
  }
  if (!Number.isSafeInteger(config.maxOutputTokens) || config.maxOutputTokens < 1 || config.maxOutputTokens > 2048) {
    throw new Error("maxOutputTokens must be between 1 and 2048");
  }
}

/**
 * Minimal text-only Gemini adapter.
 *
 * It is deliberately opt-in, allowlists one reviewed free-tier model, refuses
 * confidential inputs, reserves quota before sending, and never retries or
 * falls back to another provider. The owner must verify the Google project has
 * no linked billing account and that the model is currently free for that
 * exact project before enabling it.
 */
export class GeminiFreeClient {
  constructor(
    private readonly config: GeminiFreeConfig,
    private readonly ledger: CompanyLedger,
    private readonly fetcher: FetchLike = fetch
  ) {}

  async generate(prompt: string, options: GeminiGenerateOptions): Promise<GeminiGenerateResult> {
    validateConfig(this.config);
    if (options.dataClass === "non_confidential" && !prompt.trim()) {
      throw new Error("Prompt must not be empty");
    }
    if (options.dataClass !== "public" && options.dataClass !== "non_confidential") {
      throw new Error("Only public or non-confidential prompts are allowed");
    }
    if (!prompt.trim()) throw new Error("Prompt must not be empty");
    if (prompt.length > 12_000) throw new Error("Prompt exceeds the 12,000-character safety limit");
    if (options.systemInstruction && options.systemInstruction.length > 4_000) {
      throw new Error("System instruction exceeds the 4,000-character safety limit");
    }

    // Reserve one request before network access. A failed call still consumes
    // the local reservation so the adapter cannot oversubscribe its allowance.
    await this.ledger.reserveFreeUsage({
      provider: "google-gemini",
      model: this.config.model,
      requestUnits: 1,
      costUsd: 0,
      dailyRequestLimit: this.config.dailyRequestLimit,
      dailyUnitLimit: this.config.dailyRequestLimit
    });

    const body: Record<string, unknown> = {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: this.config.maxOutputTokens }
    };
    if (options.systemInstruction?.trim()) {
      body.systemInstruction = { parts: [{ text: options.systemInstruction }] };
    }

    const response = await this.fetcher(
      `${GEMINI_ENDPOINT}/${this.config.model}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": this.config.apiKey
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000)
      }
    );

    if (!response.ok) {
      // Do not echo provider response bodies; they can contain sensitive data.
      throw new Error(`Gemini request failed with HTTP ${response.status}; no retry or paid fallback was attempted`);
    }

    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") throw new Error("Gemini returned an invalid response");
    const data = payload as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number };
    };
    const candidate = data.candidates?.[0];
    const text = candidate?.content?.parts?.map(part => part.text ?? "").join("").trim();
    if (!text) throw new Error(`Gemini returned no text (finish reason: ${candidate?.finishReason ?? "unknown"})`);

    return {
      text,
      model: this.config.model,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
        totalTokens: data.usageMetadata?.totalTokenCount ?? 0
      }
    };
  }
}
