# Execution Engine

The current coordinator is an in-process, manually invoked dispatcher. A department worker must be explicitly registered and hold the `execute_task` capability.

## Safety boundaries
- The coordinator does not call model providers or run continuously.
- Workers return summaries, artifacts, and proposed external actions.
- Publishing, sending messages, spending, and production changes are represented as proposals only; this engine never performs them.
- Medium/high/critical tasks remain approval-gated.
- Unregistered workers and missing capabilities fail closed.

## Current limitations
- No durable execution queue or worker process.
- No model adapter, scheduler, web browser, or hosted runtime.
- Results are returned to the caller and are not yet persisted to the ledger.
- This is a safe execution foundation, not an autonomous production system.
