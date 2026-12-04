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
- On-device Qwen3 0.6B model download with checksum and GGUF validation, model load/unload, and local inference through the native llama.cpp runtime. Model weights are downloaded separately; the app does not silently use paid APIs.
- Department-specific role prompts using the same loaded local model; this is one model serving multiple roles, not 13 independent agents.
- Free public-source research in the Research tab using Wikipedia and arXiv, with links to original sources and warnings to verify claims. Research requires internet access; it does not run offline.
- Optional research synthesis using the on-device model. Retrieved source text is explicitly treated as untrusted evidence; model output still needs human verification.

## Not implemented
Embedded AI model inference, background agents, live OAuth integrations, secure token storage, automatic publishing, DMs, checkout, payment processing, order fulfilment, and cloud sync.

## Local AI hardware policy
Do not download or start all three mapped models on a phone at once. First inspect device diagnostics, then test one small CPU model with a short prompt and monitor memory, latency, temperature and battery. Device diagnostics are screening indicators, not a benchmark or guarantee. The mobile app embeds its own native llama.cpp runtime. The separate TypeScript backend adapter expects a loopback llama.cpp server; that server is not bundled into this APK.

The owner console itself remains installable from Android 6.0 (API 23). The planned native llama.cpp Android runtime has a narrower initial target: 64-bit ARM (`arm64-v8a`) and Android 9 (API 28) or newer, following the upstream Android build guidance. Older Android versions and 32-bit-only phones can still use the owner console, but must not be reported as supported for this native local-model runtime. See the [upstream llama.cpp Android guide](https://github.com/ggml-org/llama.cpp/blob/master/docs/android.md) and [Android build options](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md).

The device check now reports this runtime architecture/version gate separately from RAM. Passing the gate does not mean the model is installed, that inference works, or that the device can sustain background agents.

The Infinix X688B device family is commonly reported with a MediaTek Helio G35 and 3–4 GB RAM, depending on variant. That class of hardware should be treated as limited: no multi-model concurrency or always-on agents should be assumed. Confirm the exact RAM/ABI in the app before selecting a runtime.

## Data and safety
Data is stored in local WebView storage. Clearing app data can erase it; export backups periodically and keep them private because they may contain customer/sales details. The app does not upload backup files. Approval controls record decisions only and do not execute external actions.

Opening a signup page does not create or connect an account. A channel remains unconnected until an official OAuth integration is implemented and verified. Users must own accounts and complete platform verification.

The Android debug workflow creates a test artifact. A separate signed-release workflow publishes installable updates only after the permanent signing key and release checks succeed. The current native runtime target remains Android 9+ and arm64-v8a; this is not universal compatibility across all Android phones.
