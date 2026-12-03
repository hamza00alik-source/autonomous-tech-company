import type { ModelCandidate } from "./types.js";
import { mayUseModel } from "./policy.js";
/** Fail-closed selection scaffold; this function does not call a provider. */
export function selectModel(candidates: ModelCandidate[]): ModelCandidate {
  const eligible = candidates.filter(candidate => mayUseModel({ enabled: candidate.enabled, freeConfirmed: candidate.freeConfirmed }));
  if (eligible.length === 0) throw new Error("No verified free model is enabled. Stopping rather than using a paid fallback.");
  return eligible[0];
}
