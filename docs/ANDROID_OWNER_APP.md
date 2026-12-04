# AIIT Android Owner Console

Initial native Kotlin WebView wrapper around a local-first owner console.

Planned owner features: shared company brand identity, social account signup links, campaign drafts, local lead/sales register, cleared-revenue tracking, and owner approval records.

Not yet implemented: embedded AI model, background agents, live OAuth integrations, secure token storage, automatic publishing, DMs, checkout, payment processing, order fulfilment, or cloud sync.

Opening a signup page does not create or connect an account. A channel remains unconnected until an official OAuth integration is implemented and verified. Users must own accounts and complete platform verification.

Data is stored in local WebView storage. Clearing app data can erase it. Approval controls record decisions only and do not execute external actions. The APK workflow creates a debug test artifact, not a Play Store release.
