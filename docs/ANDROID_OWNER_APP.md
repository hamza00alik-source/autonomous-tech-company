# AIIT Android Owner Console

Native Kotlin WebView wrapper around a local-first owner console.

## Implemented owner features
- Shared company brand identity.
- Official social account signup links (these do not connect accounts).
- Campaign drafts.
- Local lead/sales register and manually recorded cleared-revenue tracker.
- Owner approval records (approval records do not execute external actions).
- JSON backup and restore using Android's system document picker. Restore validates the backup and asks before replacing local records.
- On-device readiness diagnostics: Android version, supported CPU ABIs, process bitness, total/available RAM, and available app-storage volume. Diagnostics are displayed locally and are not uploaded.

## Not implemented
Embedded AI model inference, background agents, live OAuth integrations, secure token storage, automatic publishing, DMs, checkout, payment processing, order fulfilment, and cloud sync.

## Local AI hardware policy
Do not download or start all three mapped models on a phone at once. First inspect device diagnostics, then test one small CPU model with a short prompt and monitor memory, latency, temperature and battery. Device diagnostics are screening indicators, not a benchmark or guarantee. The model server adapter in the TypeScript backend currently expects a loopback llama.cpp server; that server is not bundled into this APK.

The Infinix X688B device family is commonly reported with a MediaTek Helio G35 and 3–4 GB RAM, depending on variant. That class of hardware should be treated as limited: no multi-model concurrency or always-on agents should be assumed. Confirm the exact RAM/ABI in the app before selecting a runtime.

## Data and safety
Data is stored in local WebView storage. Clearing app data can erase it; export backups periodically and keep them private because they may contain customer/sales details. The app does not upload backup files. Approval controls record decisions only and do not execute external actions.

Opening a signup page does not create or connect an account. A channel remains unconnected until an official OAuth integration is implemented and verified. Users must own accounts and complete platform verification.

The APK workflow creates a debug test artifact, not a Play Store release.
