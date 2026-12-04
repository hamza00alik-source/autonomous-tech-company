# AIIT integration status and activation requirements

## Public research
- Implemented: live unauthenticated Wikimedia public search adapter, bounded query/result count, timeout, source titles, snippets and URLs.
- Not implemented: broad web search across publishers, browser interaction, source-quality scoring or automated fact-checking.
- No paid search API or fallback is used.

## Department workers
- Implemented: 13 department worker definitions, model routing, local llama.cpp client, task coordinator and JSON ledger.
- Not live: workers require a running local llama.cpp server and downloaded model files. No background scheduler/daemon or phone-native inference engine is shipped. Workers run only when a host invokes the engine.
- Model endpoints remain loopback-only; remote endpoints and confidential prompts are rejected.

## Social publishing
- Implemented: exact-action approval gate and platform adapter interface.
- Not connected: no Facebook, Instagram, TikTok, YouTube or LinkedIn OAuth tokens or verified publishing adapters exist. Platform APIs have different account eligibility, scopes, app review and publishing requirements.
- No account is connected until OAuth and a successful test publish are verified. A general approval is not enough; the exact action approval ID must be approved.

## Payments and revenue
- Implemented: provider-neutral HMAC-SHA256 signature, timestamp, event-shape and duplicate-event validation.
- Not connected: no payment-provider webhook endpoint, Payoneer/Stripe account, settlement feed, bank reconciliation or durable payment ledger integration is configured.
- A verified webhook is not proof of settlement in the owner's bank account. Do not count revenue until reconciled with settlement/withdrawal evidence. Manual sales entries remain unverified.

## Deployment and credentials
- No secrets are committed. OAuth credentials and provider secrets belong in a secured backend, never in the APK or Git.
- Publishing, messaging, refunds, spending and customer commitments remain blocked without explicit owner approval.
- A hosted backend, HTTPS callback domain and provider-specific account setup are still required. This repository is not a hosted service; merging code does not deploy it or connect accounts.
