# Free Usage Guard

The local ledger exposes `reserveFreeUsage()` for provider adapters to reserve quota **before** making an inference request.

## What it enforces
- Rejects any reservation whose declared cost is not exactly USD 0.
- Requires positive integer request-unit and daily limit values.
- Tracks reservations by provider, model, and UTC day.
- Atomically checks both daily request count and daily usage units.
- Serializes concurrent writes made through one `CompanyLedger` instance.
- Records every successful reservation in the audit log.

## Required adapter sequence
1. Confirm the model is enabled and officially verified as free.
2. Read its currently published/account-specific daily request and unit limits.
3. Estimate the request's unit use conservatively.
4. Call `reserveFreeUsage()` with `costUsd: 0` before the provider request.
5. If reservation fails, stop. Never retry through a paid provider.
6. If the provider rejects or fails the request, keep the reservation. This deliberately errs on the side of not overspending a free quota.

## Important limitations
- The guard is not yet wired to a live provider adapter. It is a tested local primitive.
- It trusts the adapter's declared cost, model identity, quota values, and unit estimate. Those must come from reviewed provider configuration, not user-supplied request data.
- The JSON ledger is single-process development storage. It is not safe for multiple server instances or a distributed worker fleet.
- Provider quotas can change. A successful local reservation does not guarantee provider acceptance.
- The company still has no connected inference provider. No API calls are made by this module.
