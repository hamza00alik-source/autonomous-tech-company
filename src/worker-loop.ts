import type { CompanyEngine } from "./engine.js";
import type { CompanyLedger } from "./ledger.js";

/**
 * Durable single-process queue pump.
 * Tasks are stored in the ledger before dispatch. A task with an execution
 * record is not automatically replayed, including failed tasks.
 */
export class LocalWorkerLoop {
  private running = false;

  constructor(private readonly engine: CompanyEngine, private readonly ledger: CompanyLedger) {}

  async tick(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    let processed = 0;
    try {
      const state = await this.ledger.snapshot();
      const finished = new Set(state.executions.map(item => item.taskId));
      for (const task of state.tasks) {
        if (finished.has(task.id)) continue;
        await this.engine.execute(task);
        processed += 1;
      }
    } finally {
      this.running = false;
    }
    return processed;
  }
}
