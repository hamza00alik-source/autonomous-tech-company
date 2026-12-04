# Department worker registration

AIIT has 13 department definitions and 13 model routes. The routes share three local foundation models; they do not represent 13 separately trained models.

## Runtime registration

The helper `registerLocalDepartmentWorkers` in `src/local-company.ts` builds the three model clients from local loopback endpoints, creates one draft-only worker per route, and registers them with `CompanyEngine`.

Example:

```ts
import { CompanyEngine } from "./src/engine.js";
import { registerLocalDepartmentWorkers } from "./src/local-company.js";
import routes from "./config/department-model-routing.json" with { type: "json" };

const engine = new CompanyEngine();
registerLocalDepartmentWorkers(engine, routes.routes, [
  { id: "qwen3-0.6b-instruct-q4", baseUrl: "http://127.0.0.1:8081", enabled: true },
  { id: "qwen2.5-coder-0.5b-instruct-q4", baseUrl: "http://127.0.0.1:8082", enabled: true },
  { id: "smollm2-360m-instruct-q4", baseUrl: "http://127.0.0.1:8083", enabled: true }
]);
```

Only set `enabled: true` after the corresponding local server is running and tested. If a model is missing or disabled, execution fails closed. Workers only draft; they have no external-action tools. CompanyEngine retains approval requirements.

## Department coverage

The routing configuration covers all 13 departments:
CEO Office, Product Research, Product Management, Software Engineering, AI Research, Quality Assurance, Cybersecurity, Marketing & Growth, Sales & Distribution, Customer Support, Finance, Operations, and Legal & Compliance.

These workers are created in-process when the host application starts. This is not an always-on hosted service or 118 independently running agents.
