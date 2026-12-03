# Free Inference Provider Review

**Reviewed:** 2026-12-03  
**Decision:** shortlist only; no provider is enabled by this document.

The company policy is stricter than a provider's marketing description: a candidate is usable only when the exact model is free, the account can remain on a free/no-billing configuration, the provider permits the intended business use, the current region is supported, and usage stops at the free limit. No automatic paid fallback is allowed.

## Candidate comparison

| Provider | Verified free offer | Pakistan / business-use evidence | Privacy and billing caveats | Decision |
|---|---|---|---|---|
| Google Gemini API | Selected models have free input/output tokens. The current pricing page lists `gemini-3.8-flash` and `gemini-3.1-flash-lite` as free-tier models. | Pakistan appears in Google's supported-region list. Additional Terms explicitly say the API is for developers building for professional or business purposes. | On the unpaid tier, prompts and responses may be used to improve Google products and may be reviewed by humans. Do not send confidential, personal, or customer data. Do not attach an active Cloud Billing account to the project used for unpaid-tier access. Age requirement is 18+. Per-project quota must be checked in AI Studio; published limits can change. | **Best first candidate for public/non-confidential tasks**, pending owner setup and a no-billing check. |
| GroqCloud | Official docs expose Free Plan limits, separate from Developer plan limits. The account's exact limits are shown in its console. | Services Agreement allows use of Groq APIs in a Customer Application and availability to end users. | Free quota is account/model-specific; confirm the actual model and Free tier limits in the account. Do not upgrade to Developer tier or add a payment method. Review each model's own license/terms before use. | **Second candidate**, pending model-license and account-limit verification. |
| Cloudflare Workers AI | Free Workers plan includes 10,000 Neurons per day; excess use on Free fails rather than being included. | Official docs describe availability on Free and Paid Workers plans. | Some models require Workers Paid or prepaid credits and must be excluded. Model costs are measured in Neurons, so daily free quota is finite. Whether the account setup requires a payment method has not been verified. | **Small-volume fallback candidate**, pending account setup and exact free-model checks. |
| Hugging Face Inference Providers | Current official pricing page says Free users have no included monthly inference credits. | Not relevant to the current zero-cost requirement. | Extra use requires purchased credits or a paid plan. | **Rejected for this project.** |

## Recommended sequence

1. Keep all providers disabled until the owner confirms the account can be used without billing.
2. For public/non-confidential internal tasks, test Gemini's free model quota first. Start with `gemini-3.1-flash-lite` for simple structured tasks; evaluate `gemini-3.8-flash` for harder work only if it is visible as free in the account.
3. Never send customer files, supplier prices, credentials, private code, personal information, or other confidential data to Gemini's unpaid tier.
4. Check the exact Groq Free Plan limits and the model's license in the connected account before adding a model ID to `config/models.json`.
5. Consider Cloudflare only after confirming the selected model works on Workers Free without a billing method.
6. Add hard daily usage caps, provider allowlists, and explicit stop-on-quota behavior before any adapter is connected.

## Sources

- Google Gemini pricing: https://ai.google.dev/gemini-api/docs/pricing
- Google Gemini Additional Terms: https://ai.google.dev/gemini-api/terms
- Google supported regions: https://ai.google.dev/gemini-api/docs/available-regions
- Groq rate limits: https://console.groq.com/docs/rate-limits
- Groq Services Agreement: https://console.groq.com/docs/legal/services-agreement
- Groq model catalogue and model terms: https://console.groq.com/docs/models
- Cloudflare Workers AI pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Cloudflare model access changes: https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/
- Hugging Face Inference Providers pricing: https://huggingface.co/docs/inference-providers/pricing

## Verification gaps

- No provider API key was used or tested during this review.
- No account-level rate limit, billing setting, card requirement, or actual API response was verified.
- No model has been enabled in the repository.
- This is a documentation review, not a production approval or guarantee of continued free availability.
