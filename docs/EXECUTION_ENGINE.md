# Execution Engine

The coordinator is an in-process, manually invoked dispatcher. A department worker must be explicitly registered and hold the `execute_task` capability.

## Execution history and approvals
- When constructed with a `CompanyLedger`, each execution outcome (including dispatch failures and worker failures) is persisted.
- Every proposed external action is recorded as a pending owner approval in the same ledger transaction as the execution record.
- An execution record is linked to an existing task; unknown task IDs are rejected rather than silently creating orphan history.
- Approval records are proposals only. This engine does not execute an action after approval; a separate, explicitly authorized action adapter would still be required.

## Safety boundaries
- The coordinator does not call model providers or run continuously.
- Workers return summaries, artifacts, and proposed external actions.
- Publishing, sending messages, spending, and production changes are represented as proposals only; this engine never performs them.
- Medium/high/critical tasks remain approval-gated.
- Unregistered workers and missing capabilities fail closed.
- Ledger persistence errors are surfaced to the caller; an unpersisted report is not returned as if it were durable.

## Current limitations
- No durable execution queue or worker process.
- The JSON ledger is local development storage, not a multi-process database.
- No model adapter, scheduler, web browser, or hosted runtime.
- This is a safe execution foundation, not an autonomous production system.
