# Opportunity research and CEO assessment — 3 December 2026

## Executive decision

**No product approved for development.** Two narrow workflows were researched and scored. Both remain **HOLD FOR EVIDENCE** because their apparent gaps are already addressed by existing products, and public pricing is not proof of actual buyer purchases.

This is a useful result: do not spend engineering time cloning a category simply because a buyer describes manual work.

## Opportunity A — Lightweight supplier-statement reconciliation for small finance teams

### Buyer and job
Small businesses and bookkeepers compare supplier statements against their accounts-payable ledger to find missing invoices, unapplied payments, credit notes, duplicates and balance differences.

### Evidence
1. **Xero product idea, 29 Nov 2023, with further comments in Oct–Nov 2026.** The original contributor asks for supplier-statement matching against bills and notes that they are looking to outsource the process. Later commenters describe manual work and specific matching failures, and one points to Statement Zen as an existing external solution. This is a real workflow signal, but a product-idea forum is self-selected and not a representative demand sample.  
   https://productideas.xero.com/forums/967139-purchase-orders-bills-inventory/suggestions/47511881-bills-ai-reconciliation-of-supplier-statements
2. **Accountant Forums, 26 Apr 2020.** An accounting contractor describes 50+ invoices from one supplier, manual AP entry, shipment-tracking issues and lack of POs; later in the same thread the volume rises substantially. It is older and relates to a specific COVID-supply situation, so it is supporting context rather than current market sizing.  
   https://www.accountantforums.com/threads/accounts-payable-best-practices-for-processing-heavy-multiple-invoices-cost-centers-for-1-vendor.169114/
3. **Oracle NetSuite Community.** A user describes thousands of micro-invoices and tens of thousands of unmatched AP lines. This is a severe example, but enterprise-scale and not necessarily representative of the small-business target.  
   https://community.oracle.com/netsuite/english/discussion/4477429/a-p-reconciliation-cleanup

### Existing alternatives / competitive coverage
- **Reconciles** accepts supplier statements and AP ledger exports (CSV/XLSX), identifies missing bills, payments, duplicates and amount differences; it publishes a Starter plan at $74/month billed yearly or $149 monthly. Vendor claims are not independently benchmarked.  
  https://reconciles.ai/vendor-statement-reconciliation-software
- **Parse My Statement** accepts a supplier statement PDF and a CSV/Excel ledger, offers a limited no-account daily workflow, and says the ledger stays in the browser.  
  https://parsemystatement.com/supplier-statement-reconciliation
- Xero commenters also mention Statement Zen and Dext as existing alternatives.  
  https://productideas.xero.com/forums/967139-purchase-orders-bills-inventory/suggestions/47511881-bills-ai-reconciliation-of-supplier-statements

### Possible gap to test
A simple, fully local, no-account reconciliation tool for a specific underserved accounting-export format or country-specific statement pattern. However, Parse My Statement already advertises local ledger processing and PDF/CSV matching. A generic CSV/PDF matcher is therefore not differentiated.

### Provisional score
| Dimension | Score / 5 | Reason |
|---|---:|---|
| Buyer pain | 4 | Multiple first-hand workflow descriptions |
| Frequency/severity | 4 | Monthly/recurring reconciliation; some high-volume examples |
| Underserved gap | 2 | Several direct tools already exist |
| Willingness to pay | 3 | Paid category pricing exists; no verified buyer purchase evidence |
| Organic acquisition | 3 | Searchable accounting workflow; competitive keywords |
| MVP feasibility | 4 | CSV matching is feasible; PDF extraction increases complexity |
| Zero-cost feasibility | 4 | A local CSV-first MVP could be free to operate |
| Legal/privacy feasibility | 4 | Local processing can reduce exposure; accounting data remains sensitive |
| **Weighted total** | **69/100** | |

**Decision: HOLD FOR EVIDENCE.** The competitor-gap gate fails (2/5). Before reconsidering, interview/test with actual bookkeepers or find repeated complaints about a specific statement/ledger format that incumbents demonstrably fail to support. Do not claim willingness to pay from vendor list prices alone.

## Opportunity B — Supplier cost-change and margin impact checker for Shopify wholesalers

### Buyer and job
Independent retailers import supplier price lists or compare incoming invoice costs with current product costs, identify changes, and calculate which retail prices need review to preserve target margins.

### Evidence
1. **Shopify Community, 12 Nov 2026.** A UK owner of two pet shops says they buy from around 100 suppliers, manually check invoice lines against Shopify costs, calculate new retail prices, update both stores and print labels; price increases can slip through. The owner also says supplier comparison is too time-consuming. This is a direct first-hand account, but it is one merchant, not proof of broad demand.  
   https://community.shopify.com/t/two-pet-shops-on-shopify-pos-how-do-you-handle-supplier-invoices-and-repricing/714773
2. **Shopify Community supplier price-list discussion, Nov 2026.** Merchants/developers discuss mismatched supplier codes, different units, messy files, previewing changes and keeping unmatched rows for human review. The discussion includes product developers promoting their own tools, so treat it as mixed-quality qualitative evidence.  
   https://community.shopify.com/t/merchants-what-s-the-most-time-consuming-part-of-working-with-supplier-price-lists/713019/11
3. **Shopify Community, 6 Apr 2026.** A merchant asks how to update retail prices when a supplier increases costs without damaging margins. Replies describe supplier-file comparisons and margin rules; some replies disclose their own products, reducing independence.  
   https://community.shopify.com/t/supplier-increase-pricing/600870

### Existing alternatives / competitive coverage
- **CostSentry** offers supplier CSV/Excel comparison, SKU matching, price-change and margin-impact alerts; it advertises a free plan for one supplier/up to 1,000 SKUs and paid plans from $19/month.  
  https://costsentry.app/
- **CostWork** advertises supplier file imports, SKU/barcode matching, cost/stock updates and margin warnings at $14.99/month.  
  https://apps.shopify.com/costwork
- **Cratevero** includes receiving, discrepancy cases, PO/receipt/invoice matching and landed-cost features; its app listing advertises a free tier and paid tiers.  
  https://apps.shopify.com/cratevero

### Possible gap to test
A narrow workflow for a particular wholesale vertical where the same supplier product appears under inconsistent pack sizes or supplier codes, and where current tools demonstrably mis-match or miscalculate landed cost. No evidence gathered yet establishes a specific vertical, repeated failure rate, or buyer willingness to pay for this gap.

### Provisional score
| Dimension | Score / 5 | Reason |
|---|---:|---|
| Buyer pain | 4 | Recent first-hand merchant report |
| Frequency/severity | 4 | Repeated supplier-file and invoice cycle |
| Underserved gap | 2 | Multiple products cover supplier cost/margin monitoring |
| Willingness to pay | 2 | Competitor pricing exists; no verified buyer purchase evidence |
| Organic acquisition | 3 | Shopify App Store/search can reach buyers, but competition is established |
| MVP feasibility | 4 | CSV-first local checker is feasible |
| Zero-cost feasibility | 4 | Browser-only local MVP can avoid recurring infrastructure |
| Legal/privacy feasibility | 4 | Local-first file handling is possible; uploaded commercial data is sensitive |
| **Weighted total** | **66/100** | |

**Decision: HOLD FOR EVIDENCE.** The competitor-gap gate fails (2/5), and willingness-to-pay evidence is weak. Do not build another generic supplier price or margin tracker.

## CEO conclusion

Neither candidate clears the mandatory gates. No product is selected and no development is authorized.

### Next validation actions
1. For Opportunity A, identify a named buyer segment and one repeated reconciliation failure that Reconciles, Parse My Statement, Statement Zen and accounting-suite tools do not handle well.
2. For Opportunity B, narrow to one vertical and collect independent owner reports showing a specific matching or landed-cost failure that existing Shopify apps do not solve.
3. Seek direct evidence of an actual budget, purchase, or paid workaround. Public competitor pricing alone is not enough.
4. Re-score only after new evidence. A build-candidate decision permits a prototype proposal, not public release or customer outreach.

## Evidence quality cautions
- Forum posts are self-selected and cannot establish market size.
- Some discussions include vendors or developers promoting their own products.
- Competitor capabilities and prices above are vendor-stated and can change; no hands-on product benchmark was performed.
- No customer interviews, purchases, conversion rates, or willingness-to-pay commitments have been verified.
- All research was reviewed on 3 December 2026.
