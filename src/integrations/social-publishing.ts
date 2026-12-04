export type SocialPlatform = "facebook" | "instagram" | "tiktok" | "youtube" | "linkedin";
export interface PublishRequest { platform: SocialPlatform; accountId: string; content: string; approvalId: string; }
export interface PublishResult { platform: SocialPlatform; providerPostId: string; publishedAt: string; }
export interface SocialPublisher { publish(request: PublishRequest): Promise<PublishResult>; }
export type ApprovalLookup = (approvalId: string) => Promise<"pending" | "approved" | "rejected">;

/** Exact-action approval gate. Missing OAuth/API adapters fail closed. */
export class ApprovedSocialPublishing {
  constructor(private readonly approvalStatus: ApprovalLookup, private readonly adapters: Partial<Record<SocialPlatform, SocialPublisher>>) {}
  async publish(request: PublishRequest): Promise<PublishResult> {
    if (!request.approvalId.trim()) throw new Error("An approval ID is required");
    if (!request.accountId.trim() || !request.content.trim()) throw new Error("A connected account and non-empty content are required");
    const status = await this.approvalStatus(request.approvalId);
    if (status !== "approved") throw new Error("Publishing blocked: the exact action has not been approved");
    const adapter = this.adapters[request.platform];
    if (!adapter) throw new Error("No verified " + request.platform + " OAuth/API adapter is connected");
    return adapter.publish(request);
  }
}
