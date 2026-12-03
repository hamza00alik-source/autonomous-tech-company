# Roadmap

## Stage 0 — Foundation
- [x] Independent repository created.
- [x] Company identity and approval policy defined.
- [x] Department catalogue and fail-closed model-routing scaffold added.
- [x] Run CI and validate repository build.

## Stage 1 — Reliable operating core
- [x] Local JSON task ledger and persistent approval queue with audit history (single-process development scaffold).
- [x] Local free-usage reservation ledger with atomic per-model daily request/unit caps and paid-cost rejection (provider adapters must reserve before calling).
- [x] In-process department worker dispatcher with explicit capabilities and fail-closed approval proposals.
- [x] Persist execution outcomes and create pending approval records for proposed external actions.
- [x] Gemini text-only free-tier adapter implemented with allowlist, no-billing confirmation gate, local quota reservation, and no fallback (mock-tested only; remains disabled).
- [ ] Owner verifies actual AI Studio free-tier account, no linked billing, and live model quota before enabling. See `docs/GEMINI_ADAPTER.md`.
- [ ] Automated tests and security review.

## Stage 2 — Research and product selection
- [ ] Evidence-backed market research workflow.
- [ ] Competitor and licensing review.
- [ ] Validate buyer pain and willingness to pay.
- [ ] Select one narrow product opportunity.

## Stage 3 — Product delivery
- [ ] Build a small useful product.
- [ ] Add QA, documentation, accessibility, and security checks.
- [ ] Prepare a release package for owner review.
- [ ] Publish only after explicit approval.

## Stage 4 — Revenue operations
- [ ] Verify international payment and payout eligibility.
- [ ] Track sales, refunds, fees, expenses, and net revenue.
- [ ] Add approval-gated customer support.
- [ ] Report verified income to owner.

No paid infrastructure before explicit owner approval after revenue or a separate budget decision.
