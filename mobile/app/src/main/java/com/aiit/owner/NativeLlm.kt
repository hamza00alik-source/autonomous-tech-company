package com.aiit.owner

/** Thin JNI facade over the pinned llama.cpp CPU runtime. */
object NativeLlm {
    init { System.loadLibrary("aiit_llm") }
    external fun nativeLoadModel(path: String): Boolean
    external fun nativeGenerate(prompt: String, maxTokens: Int): String
    external fun nativeUnloadModel()
}
