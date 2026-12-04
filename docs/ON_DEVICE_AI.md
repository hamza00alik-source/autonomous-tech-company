# AIIT on-device AI runtime

## Runtime and model
- Native CPU inference is integrated through llama.cpp, pinned to upstream commit `a274a3948fa5c917d54a3f28fe8af74bca513688`.
- Initial supported ABI: Android `arm64-v8a`, Android API 28+.
- The APK builds the native runtime but does not bundle model weights.
- The first selectable model is Qwen3-0.6B-Instruct Q4_K_M (GGUF), downloaded on explicit user request from the listed Hugging Face repository.
- One model is loaded at a time; the runtime uses a 2048-token context and caps generation at 160 tokens for the first mobile test.
- The downloaded model is stored in app-private storage. Uninstalling/clearing app data removes it.
- Download is explicit, progress-reported, checked for GGUF magic and hashed locally. It is not a cryptographic publisher signature check.

## What it does
- The AI tab lets the owner download, load, prompt, and unload the model.
- Generation runs on a background executor and inference uses JNI/native llama.cpp.
- It does not require a paid API key or remote model fallback. Model download requires internet; generation is local/offline once loaded.

## Device limits
- Native build targets arm64-v8a only. Other Android devices can install only if an ABI is added to the APK; this initial APK is not universal.
- At least 1.2 GB currently available RAM is required by the app-side preflight; actual model fit and speed depend on the phone.
- Model weights are approximately 484 MB; allow additional free storage and RAM for context/cache.
- Low-end phones may be slow or terminate the process under memory pressure. Do not run several workers/models concurrently.
- This is a first inference path, not yet a background always-on agent host. Android battery/background limits apply.

## Build
Android Gradle builds fetch the pinned llama.cpp source with CMake and compile the native CPU library for arm64-v8a. CI build success confirms compilation, not physical-device inference. A physical Android test is still required before declaring runtime compatibility verified.
