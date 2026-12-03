# Product discovery and selection

## Purpose
Prevent attractive but undifferentiated ideas from consuming engineering time. Every product must earn a build decision with evidence.

## Evidence record
Each source record stores its URL and observation date, buyer segment, concrete problem, frequency or severity, current workaround, willingness-to-pay signal, competitor coverage, and confidence. Prefer first-hand buyer reports, support forums, reviews, pricing pages, documentation and direct market evidence. Repeated copies of one claim are not independent sources.

## Weighted score (0–100)
Score each dimension from 0 to 5. The score is a prioritization aid, not proof of demand.

| Dimension | Weight |
|---|---:|
| Buyer pain | 20 |
| Frequency/severity | 15 |
| Underserved gap vs competitors | 15 |
| Willingness-to-pay evidence | 15 |
| Organic acquisition potential | 10 |
| Small MVP feasibility | 10 |
| Zero-cost operating feasibility | 10 |
| Legal/privacy feasibility | 5 |

## Mandatory gates
A build candidate must pass all gates:
1. At least three distinct source URLs.
2. At least two buyer-pain records and pain score of 3/5 or higher.
3. Competitor gap score of at least 3/5.
4. At least one willingness-to-pay signal and score of 2/5 or higher.
5. Organic acquisition score of 3/5 or higher; assume no cold outreach.
6. MVP feasibility score of 3/5 or higher.
7. Zero-cost feasibility score of 4/5 or higher.
8. Legal/privacy feasibility score of 3/5 or higher.

## Decisions
- build_candidate: score at least 70 and every mandatory gate passes. This authorizes a product brief/prototype proposal only, not public release, spending or customer commitments.
- hold_for_evidence: evidence is incomplete, a gate fails, or score is below 70.
- reject: fatal legal/privacy or zero-cost feasibility (score 0), or score below 40 after at least three independent sources.

## Research integrity and owner controls
- Separate source claims from company conclusions; record dates and confidence.
- Do not invent interviews, purchases, conversion rates or market sizes.
- Competitors do not automatically invalidate an idea; identify the exact unmet workflow.
- Never upload confidential buyer/supplier data to external models without explicit owner approval and a reviewed data policy.
- No paid API, hosting, ads, data provider or trial. If the MVP cannot operate within verified free limits, hold it.
- No building from a score alone. CEO review must explain buyer, pain, workaround, differentiation, acquisition path, costs, risks and validation gaps.
- Publishing, customer contact, spending and commitments remain owner-approval gated.

## Current candidate status
Supplier Price Intelligence remains validation only. Generic comparison and supplier matching already have competitors. Investigate narrower gaps such as invoice-vs-PO discrepancy detection, cross-supplier landed-cost comparison, or margin-aware repricing. Do not build until the evidence gates pass.
