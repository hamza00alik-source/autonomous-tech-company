import test from 'node:test';
import assert from 'node:assert/strict';
import { assessOpportunity, scoreOpportunity, type ProductOpportunity } from '../src/product-discovery.js';
const sample: ProductOpportunity = { id: 'sample', name: 'Focused tool', buyerSegment: 'Small retailers', problemStatement: 'Repeated manual checks', proposedSolution: 'Local-first utility', evidence: [
{ id:'1', sourceUrl:'https://a.example/pain', observedAt:'2026-12-01', kind:'buyer_pain', buyerSegment:'Retailers', problem:'Manual checks', frequencyOrSeverity:'Weekly', currentWorkaround:'Spreadsheets', willingnessToPaySignal:'Unknown', competitorCoverage:'Partial', confidence:'high' },
{ id:'2', sourceUrl:'https://b.example/pain', observedAt:'2026-12-01', kind:'buyer_pain', buyerSegment:'Retailers', problem:'Errors missed', frequencyOrSeverity:'Monthly', currentWorkaround:'Manual review', willingnessToPaySignal:'Unknown', competitorCoverage:'Partial', confidence:'medium' },
{ id:'3', sourceUrl:'https://c.example/pricing', observedAt:'2026-12-02', kind:'willingness_to_pay', buyerSegment:'Retailers', problem:'Paid alternatives exist', frequencyOrSeverity:'Ongoing', currentWorkaround:'Paid tool', willingnessToPaySignal:'Existing paid alternatives', competitorCoverage:'Partial', confidence:'medium' }
], scores:{ pain:4, frequency:4, underservedGap:4, willingnessToPay:3, organicAcquisition:4, mvpFeasibility:4, zeroCostFeasibility:5, legalPrivacyFeasibility:4 } };
test('score normalizes 0..5 to 0..100', () => { assert.equal(scoreOpportunity({ pain:5, frequency:5, underservedGap:5, willingnessToPay:5, organicAcquisition:5, mvpFeasibility:5, zeroCostFeasibility:5, legalPrivacyFeasibility:5 }),100); assert.equal(scoreOpportunity({ pain:0, frequency:0, underservedGap:0, willingnessToPay:0, organicAcquisition:0, mvpFeasibility:0, zeroCostFeasibility:0, legalPrivacyFeasibility:0 }),0); });
test('strong evidence passes all gates', () => { const result=assessOpportunity(sample); assert.equal(result.score,79); assert.equal(result.decision,'build_candidate'); assert.equal(result.risks.length,0); });
test('incomplete evidence stays on hold', () => { assert.equal(assessOpportunity({ ...sample, evidence:sample.evidence.slice(0,1) }).decision,'hold_for_evidence'); });
test('zero cost feasibility of zero rejects', () => { assert.equal(assessOpportunity({ ...sample, scores:{ ...sample.scores, zeroCostFeasibility:0 } }).decision,'reject'); });
test('scores outside 0..5 throw', () => { assert.throws(() => scoreOpportunity({ ...sample.scores, pain:6 }),/expected 0..5/); });

test('research case A remains on hold at 69 because competitor gap gate fails', () => {
  const scores = { pain:4, frequency:4, underservedGap:2, willingnessToPay:3, organicAcquisition:3, mvpFeasibility:4, zeroCostFeasibility:4, legalPrivacyFeasibility:4 };
  assert.equal(scoreOpportunity(scores),69);
  const evidence = sample.evidence.map(item => ({ ...item }));
  assert.equal(assessOpportunity({ ...sample, id:'supplier-statement-reconciliation', scores, evidence }).decision,'hold_for_evidence');
});

test('research case B scores 66 and remains on hold', () => {
  const scores = { pain:4, frequency:4, underservedGap:2, willingnessToPay:2, organicAcquisition:3, mvpFeasibility:4, zeroCostFeasibility:4, legalPrivacyFeasibility:4 };
  assert.equal(scoreOpportunity(scores),66);
  const evidence = sample.evidence.map(item => ({ ...item }));
  assert.equal(assessOpportunity({ ...sample, id:'shopify-supplier-cost-margin', scores, evidence }).decision,'hold_for_evidence');
});
