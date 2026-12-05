# Autonomous Tech Company

A free-first, owner-supervised AI technology company foundation, independent of the legacy ai-operating-system project.

## Mission
Build and own useful software products and intellectual property for international customers. This is a product company, not a freelancer marketplace agency.

## Non-negotiable rules
- $0 operating-cost target until the company earns revenue.
- Never silently use paid APIs, models, trials, credits or paid fallback providers.
- No external messages, publishing, spending, customer commitments, refunds or production/security changes without explicit owner approval.
- **No sending before approval.**
- Never send confidential customer or supplier data to external models without an approved data policy.
- Never claim a provider, agent, product, deployment, customer or revenue is live until verified.
- If free quota is unavailable or exhausted, stop; never fall back to paid usage.

## Departments
CEO Office; Product Research; Product Management; Software Engineering; AI Research; Quality Assurance; Cybersecurity; Marketing & Growth; Sales & Distribution; Customer Support; Finance; Operations; Legal & Compliance.

Departments are logical responsibilities, not separately deployed agents.

## Android owner app
The Android app includes on-device Qwen3 inference after a one-time model download, department role prompts, free public-source research from Wikipedia and arXiv with optional on-device synthesis, local brand setup, campaign drafts, lead/sales records, approval records, backup/restore, and device diagnostics. Manual sales amounts are owner-entered and unverified. Connected social OAuth, automated publishing, outbound messaging, payment processing, verified revenue reconciliation, and cloud sync are not connected. Account signup and verification remain owner-controlled. A channel is not connected until an official OAuth integration is implemented and verified. See docs/ANDROID_OWNER_APP.md.

## CPU model system
See docs/CPU_MODEL_INTEGRATION.md, docs/MODEL_OPERATIONS.md, docs/DEPARTMENT_WORKERS.md and training/README.md. Three compact model families are mapped across departments. All remain disabled until configured; model weights are not in Git.

## Verified status
- Android owner app: native local AI and public-source research are implemented; APK release 0.3.2 is being built and must pass signed artifact verification. Physical-device testing is still required.
- Local TypeScript API: single-process background queue and department worker registry are implemented; model endpoints must be configured locally. These backend workers are not connected to the Android app.
- Active autonomous workers: none verified.
- Live social accounts connected: none.
- Product released: none.
- Revenue: USD 0.

## Local company API

A loopback-only owner-controlled API is available via `npm run company:start`. It provides task submission, local worker dispatch when explicitly configured, approval records, audit history and a company summary. Mutating requests require a local owner token. It deliberately has no external-action executor. See [docs/LOCAL_API.md](docs/LOCAL_API.md). The API is not yet connected to the Android app and is not a hosted service.
