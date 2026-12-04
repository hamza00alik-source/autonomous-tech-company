import { createHmac, timingSafeEqual } from "node:crypto";
export interface VerifiedPaymentEvent { eventId: string; type: "payment.succeeded"; amountMinor: number; currency: string; provider: string; providerReference: string; occurredAt: string; }
export interface WebhookConfig { provider: string; signingSecret: string; maxAgeSeconds?: number; }

/** Provider-neutral signed-webhook verifier. It records no money and never trusts client-entered amounts. */
export class VerifiedPaymentWebhook {
  private readonly seen = new Set<string>();
  constructor(private readonly config: WebhookConfig) {
    if (!config.provider.trim() || config.signingSecret.length < 24) throw new Error("A provider name and strong webhook signing secret are required");
  }
  verify(rawBody: string, signatureHex: string, now = Date.now()): VerifiedPaymentEvent {
    if (!/^[a-f0-9]{64}$/i.test(signatureHex)) throw new Error("Invalid webhook signature format");
    const expected = createHmac("sha256", this.config.signingSecret).update(rawBody, "utf8").digest();
    const supplied = Buffer.from(signatureHex, "hex");
    if (supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) throw new Error("Webhook signature verification failed");
    const data: unknown = JSON.parse(rawBody);
    if (!data || typeof data !== "object") throw new Error("Invalid webhook payload");
    const e = data as Record<string, unknown>;
    if (e.type !== "payment.succeeded" || typeof e.id !== "string" || typeof e.amountMinor !== "number" ||
      !Number.isSafeInteger(e.amountMinor) || e.amountMinor <= 0 || typeof e.currency !== "string" ||
      typeof e.reference !== "string" || typeof e.createdAt !== "string") throw new Error("Unsupported or incomplete payment event");
    const occurred = Date.parse(e.createdAt), maxAge = (this.config.maxAgeSeconds ?? 300) * 1000;
    if (!Number.isFinite(occurred) || Math.abs(now - occurred) > maxAge) throw new Error("Payment event is outside the accepted time window");
    if (this.seen.has(e.id)) throw new Error("Duplicate payment event rejected");
    this.seen.add(e.id);
    return { eventId: e.id, type: "payment.succeeded", amountMinor: e.amountMinor, currency: e.currency.toUpperCase(), provider: this.config.provider, providerReference: e.reference, occurredAt: new Date(occurred).toISOString() };
  }
}
