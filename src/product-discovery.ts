export type EvidenceKind = 'buyer_pain' | 'workaround' | 'willingness_to_pay' | 'competitor' | 'channel' | 'technical' | 'legal';
export type EvidenceConfidence = 'low' | 'medium' | 'high';
export interface ResearchEvidence { id: string; sourceUrl: string; observedAt: string; kind: EvidenceKind; buyerSegment: string; problem: string; frequencyOrSeverity: string; currentWorkaround: string; willingnessToPaySignal: string; competitorCoverage: string; confidence: EvidenceConfidence; notes?: string; }
export interface OpportunityScores { pain: number; frequency: number; underservedGap: number; willingnessToPay: number; organicAcquisition: number; mvpFeasibility: number; zeroCostFeasibility: number; legalPrivacyFeasibility: number; }
export interface ProductOpportunity { id: string; name: string; buyerSegment: string; problemStatement: string; proposedSolution: string; evidence: ResearchEvidence[]; scores: OpportunityScores; }
export type OpportunityDecision = 'build_candidate' | 'hold_for_evidence' | 'reject';
export interface OpportunityAssessment { opportunityId: string; score: number; decision: OpportunityDecision; gates: { name: string; passed: boolean; reason: string }[]; strengths: string[]; risks: string[]; }
const weights: Record<keyof OpportunityScores, number> = { pain: 20, frequency: 15, underservedGap: 15, willingnessToPay: 15, organicAcquisition: 10, mvpFeasibility: 10, zeroCostFeasibility: 10, legalPrivacyFeasibility: 5 };
function validScore(value: number): boolean { return Number.isFinite(value) && value >= 0 && value <= 5; }
export function scoreOpportunity(scores: OpportunityScores): number {
  for (const key of Object.keys(weights) as (keyof OpportunityScores)[]) if (!validScore(scores[key])) throw new Error('Invalid ' + key + ' score: expected 0..5');
  return Math.round((Object.keys(weights) as (keyof OpportunityScores)[]).reduce((sum, key) => sum + scores[key] * weights[key], 0) / 5);
}
export function assessOpportunity(opportunity: ProductOpportunity): OpportunityAssessment {
  const score = scoreOpportunity(opportunity.scores);
  const evidence = opportunity.evidence;
  const sources = new Set(evidence.map(item => item.sourceUrl)).size;
  const painEvidence = evidence.filter(item => item.kind === 'buyer_pain').length;
  const paymentEvidence = evidence.filter(item => item.kind === 'willingness_to_pay').length;
  const gates = [
    { name: 'Independent evidence', passed: sources >= 3, reason: sources + '/3 distinct source URLs' },
    { name: 'Observed buyer pain', passed: painEvidence >= 2 && opportunity.scores.pain >= 3, reason: painEvidence + ' pain records; score ' + opportunity.scores.pain + '/5' },
    { name: 'Underserved competitor gap', passed: opportunity.scores.underservedGap >= 3, reason: 'Gap score ' + opportunity.scores.underservedGap + '/5' },
    { name: 'Willingness-to-pay signal', passed: paymentEvidence >= 1 && opportunity.scores.willingnessToPay >= 2, reason: paymentEvidence + ' payment-signal records; score ' + opportunity.scores.willingnessToPay + '/5' },
    { name: 'Organic customer acquisition', passed: opportunity.scores.organicAcquisition >= 3, reason: 'Acquisition score ' + opportunity.scores.organicAcquisition + '/5; no cold outreach assumed' },
    { name: 'Small feasible MVP', passed: opportunity.scores.mvpFeasibility >= 3, reason: 'MVP feasibility ' + opportunity.scores.mvpFeasibility + '/5' },
    { name: 'Zero-cost operation', passed: opportunity.scores.zeroCostFeasibility >= 4, reason: 'Zero-cost feasibility ' + opportunity.scores.zeroCostFeasibility + '/5' },
    { name: 'Legal and privacy safety', passed: opportunity.scores.legalPrivacyFeasibility >= 3, reason: 'Legal/privacy feasibility ' + opportunity.scores.legalPrivacyFeasibility + '/5' }
  ];
  const failed = gates.filter(g => !g.passed);
  const fatal = opportunity.scores.legalPrivacyFeasibility === 0 || opportunity.scores.zeroCostFeasibility === 0;
  const decision: OpportunityDecision = fatal || (score < 40 && sources >= 3) ? 'reject' : score >= 70 && failed.length === 0 ? 'build_candidate' : 'hold_for_evidence';
  const strengths = (Object.keys(opportunity.scores) as (keyof OpportunityScores)[]).filter(key => opportunity.scores[key] >= 4);
  return { opportunityId: opportunity.id, score, decision, gates, strengths, risks: failed.map(g => g.name + ': ' + g.reason) };
}
