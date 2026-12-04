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

## Current stage
Foundation, execution scaffolding and evidence-based product discovery. The CPU local-model adapter and model-routing catalogue are implemented but disabled. No model weights are bundled or installed, no model server is running, and no deployed autonomous workforce is claimed.

## Departments
CEO Office; Product Research; Product Management; Software Engineering; AI Research; Quality Assurance; Cybersecurity; Marketing & Growth; Sales & Distribution; Customer Support; Finance; Operations; Legal & Compliance.

Departments are logical responsibilities, not separate deployed agents. Start with a coordinator and shared worker pool; expand only when real workloads justify it.

## Model integration
- [CPU model integration and setup](docs/CPU_MODEL_INTEGRATION.md)
- Model catalogue: config/local-models.json
- Department routes: config/department-model-routing.json
- Local llama.cpp adapter: src/providers/llama-cpp-local.ts
- All local models and routes are disabled by default. No remote or paid fallback is permitted.

## Product selection
- [Product discovery and selection](docs/PRODUCT_DISCOVERY.md)
- [Opportunity research and CEO assessment (3 Dec 2026)](docs/OPPORTUNITY_RESEARCH_2026-12-03.md)
- Structured evidence: research/opportunities-2026-12-03.json

Two researched opportunities remain on hold (69/100 and 66/100). Neither has passed the competitor-gap gate; one also lacks a credible willingness-to-pay signal. No product build is authorized.

## Quick start
Requires Node.js 20+.
```bash
npm install
npm run check
```
No model provider is enabled by default. See config/models.json, config/local-models.json and .env.example.

## Security
Never commit API keys, credentials, customer files, supplier invoices or private business data. Use private runtime environment variables only after reviewing provider terms and account billing settings. The *_FREE_CONFIRMED flag is an owner assertion, not a guarantee against provider billing.

## Status
- Repository foundation and CI: established; CI must verify this model-integration branch.
- Execution history and approval proposals: local ledger scaffold when configured.
- Zero-cost usage guard: local per-model daily reservations; not a provider quota guarantee.
- Running agents: none.
- Gemini adapter: mock-tested; disabled pending owner verification of free-tier access and no-billing status.
- Local llama.cpp adapter: added with loopback-only enforcement and mock tests; disabled pending local model installation and runtime verification.
- Product discovery: scorecard, mandatory gates, research evidence and tests implemented.
- Product released: none.
- Revenue: USD 0.
