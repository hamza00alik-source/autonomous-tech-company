# Local AIIT company API

This service is a local development control plane. It is not a hosted backend and it does not expose itself to the public internet.

## Safety defaults

- Binds only to `127.0.0.1` by default; non-loopback bind addresses are rejected.
- No CORS access from non-local origins.
- Mutating requests require an owner bearer token of at least 24 characters.
- No publishing, customer messaging, spending, refunds, or production changes are implemented.
- Model workers are disabled unless explicitly enabled.
- Model endpoints must be loopback HTTP endpoints; the model adapter rejects remote hosts.
- No paid provider or paid fallback is supported.
- The JSON ledger is a single-process development store, not a production multi-user database.

## Start

Install the repository's development dependencies, then set a local owner token and start the API:

```bash
export AIIT_OWNER_TOKEN='replace-with-a-random-secret-at-least-24-characters'
npm run company:start
```

The service listens on `http://127.0.0.1:8787`.

To enable local model-backed workers, start the local llama.cpp servers separately and configure **every** model ID referenced by `config/department-model-routing.json`:

```bash
export AIIT_LOCAL_WORKERS_ENABLED=true
export AIIT_MODEL_ENDPOINTS='{"qwen3-0.6b-instruct-q4":"http://127.0.0.1:8080","qwen2.5-coder-0.5b-instruct-q4":"http://127.0.0.1:8081","smollm2-360m-instruct-q4":"http://127.0.0.1:8082"}'
```

The model servers must be local. The API will fail closed if any configured route has no client. Do not expose llama.cpp servers on a public interface.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Service mode and worker status |
| GET | `/company/summary` | Task/execution counts and verified revenue status |
| GET | `/tasks` | Task and execution history |
| GET | `/queue` | Pending tasks and local worker readiness |
| GET | `/approvals` | Pending and decided approvals |
| GET | `/audit` | Append-only audit events |
| GET | `/research?q=...` | Free public-source discovery using Wikipedia and arXiv |
| GET | `/integrations` | Explicit status of social, storefront, payment and messaging connections |
| POST | `/tasks` | Store a task for background local-worker processing |
| POST | `/approvals/:id` | Record an owner approval/rejection decision |

All POST requests require `Authorization: Bearer $AIIT_OWNER_TOKEN` and JSON content type. The task endpoint stores the task and returns its queue status. The local background worker later creates a draft execution record. Approving an item records the decision; it does not publish, send, pay, or otherwise execute it.

## Limitations

- The local API has a single-process background queue pump. Tasks are persisted before dispatch and processed when all configured local model endpoints are available. It is not a distributed or multi-device queue; failed tasks are recorded and are not automatically retried.
- The ledger is local JSON and is not suitable for concurrent multi-device operation.
- Workers use small local models and produce drafts; they are not autonomous agents with tool access.
- Public-source discovery is available through unauthenticated Wikipedia and arXiv endpoints. It is not a general web search engine, and retrieved text must be checked at source.
- Social OAuth, storefront, payment processor, customer acquisition channel, and verified revenue reconciliation are not connected. `/integrations` reports these as not connected rather than implying they are live.
- There is no automated publisher, outbound messaging executor, payment collection, or bank/Payoneer reconciliation.
- The Android app does not yet call this API. This API currently runs on a Node.js host where local llama.cpp servers are available.
- A passing build or API test does not prove model quality or physical-device compatibility.
