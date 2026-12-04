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

Departments are logical responsibilities, not separate deployed agents. One model-backed worker per department can be instantiated by the local worker registry after local servers are installed and enabled.

## CPU model system
- [CPU integration overview](docs/CPU_MODEL_INTEGRATION.md)
- [Model operations and setup](docs/MODEL_OPERATIONS.md)
- [Department worker registration](docs/DEPARTMENT_WORKERS.md)
- [CPU fine-tuning workflow](training/README.md)
- Catalogue: config/local-models.json
- Department routes: config/department-model-routing.json
- Local inference adapter: src/providers/llama-cpp-local.ts
- Department worker factory: src/department-workers.ts
- Runtime registration: src/local-company.ts
- Model download/start/stop: npm run models:download, npm run models:start, npm run models:stop
- Smoke evaluation: npm run evaluate:local

Three compact model families are mapped across all 13 departments. All remain disabled until explicitly configured. No paid or remote fallback exists. Model weights are downloaded separately and must never be committed to Git.

## Quick start
Requires Node.js 20+ for code checks. Model inference additionally requires a compatible CPU computer, disk/RAM, Python Hugging Face CLI and a locally built llama.cpp server.

```bash
npm install
npm run check
```

See [Model Operations](docs/MODEL_OPERATIONS.md) for the local setup. No model is downloaded or started automatically.

## Product selection
- [Product discovery and selection](docs/PRODUCT_DISCOVERY.md)
- [Opportunity research and CEO assessment (3 Dec 2026)](docs/OPPORTUNITY_RESEARCH_2026-12-03.md)
- Structured evidence: research/opportunities-2026-12-03.json

Two researched opportunities remain on hold (69/100 and 66/100). Neither has passed the competitor-gap gate; one also lacks a credible willingness-to-pay signal. No product build is authorized.

## Security
Never commit API keys, credentials, customer files, supplier invoices, private business data or model weights. Local inference is loopback-only. Workers produce drafts and have no external-action tools. Owner approval remains required for external communications, publishing, spending, refunds, customer commitments and production/security changes.

## Verified status
- Local adapter, model registry, department worker factory and registration helper: implemented; CI checks are pending for the final branch head.
- Three GGUF download sources and local server scripts: implemented; weights not downloaded by GitHub.
- Smoke evaluation: implemented; no real model benchmark run yet.
- CPU LoRA training script: implemented as an optional local workflow; no training run or adapter produced.
- Local inference servers: not installed or running in this hosted repository environment.
- Active autonomous workers: none verified.
- Product released: none.
- Revenue: USD 0.
