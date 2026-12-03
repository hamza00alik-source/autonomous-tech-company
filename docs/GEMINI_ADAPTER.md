# Gemini Free-Tier Adapter

## Status
Adapter implemented and tested with a mocked HTTP transport. It is **not enabled** and has not made a live API call. No API key or provider account is configured in this repository.

## Reviewed model
- Provider: Google Gemini API
- Model allowlist: `gemini-3.1-flash-lite`
- Endpoint: `generateContent` REST API
- Region: Pakistan appears in Google's published supported-region list.
- Pricing: Google's published pricing page lists a free tier for this model.
- Data use: unpaid-tier prompts and responses may be used to improve Google products. Do not send confidential, personal, customer, supplier, credential, or private company data.

## Enablement gate (owner must complete)
1. Confirm the Google account meets Google's age and terms requirements.
2. Create an API key in Google AI Studio.
3. Confirm the project is on the Free tier and has no linked Google Cloud billing account. Do not add a card, billing account, prepaid credits, or paid plan.
4. Confirm `gemini-3.1-flash-lite` is currently listed as free for that exact project and inspect its current daily limits in AI Studio.
5. Set the key only as a private runtime secret. Never commit it.
6. Set the enablement flags and daily request cap only after completing the checks above.

If free-tier access is unavailable, the model is removed from the free tier, a quota is exhausted, or any request returns an error, stop. The adapter makes one request only and has no retry or paid fallback.

## Safety and limitations
- Text-only input. No tools, grounding, URL fetch, file upload, or external action.
- Only public or non-confidential prompts are accepted.
- A local usage reservation is written before network access; failed requests still consume the local reservation.
- The local quota is a conservative client-side cap, not Google's live quota enforcement or a billing guarantee.
- The adapter trusts the owner's confirmation that billing is disabled. The code cannot inspect Google Cloud billing state.
- The local JSON ledger is single-process development storage.
- No live provider call was made as part of this implementation.

## Official references
- Pricing: https://ai.google.dev/gemini-api/docs/pricing
- API quickstart: https://ai.google.dev/gemini-api/docs/get-started
- Supported regions: https://ai.google.dev/gemini-api/docs/available-regions
- Additional terms: https://ai.google.dev/gemini-api/terms
- Rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
