#include <jni.h>
#include <android/log.h>
#include <llama.h>
#include <algorithm>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

#define LOG_TAG "AIITNativeLLM"
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

namespace {
std::mutex g_mutex;
llama_model * g_model = nullptr;
bool g_backend_ready = false;

void release_model() {
    if (g_model) {
        llama_model_free(g_model);
        g_model = nullptr;
    }
}
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_aiit_owner_NativeLlm_nativeLoadModel(JNIEnv * env, jobject, jstring path_value) {
    const char * path = env->GetStringUTFChars(path_value, nullptr);
    if (!path) return JNI_FALSE;
    std::lock_guard<std::mutex> lock(g_mutex);
    release_model();
    if (!g_backend_ready) {
        llama_backend_init();
        g_backend_ready = true;
    }
    auto params = llama_model_default_params();
    params.n_gpu_layers = 0;
    g_model = llama_model_load_from_file(path, params);
    env->ReleaseStringUTFChars(path_value, path);
    if (!g_model) {
        LOGE("Could not load GGUF model");
        return JNI_FALSE;
    }
    return JNI_TRUE;
}

extern "C" JNIEXPORT jstring JNICALL
Java_com_aiit_owner_NativeLlm_nativeGenerate(JNIEnv * env, jobject, jstring prompt_value, jint max_tokens) {
    const char * prompt_chars = env->GetStringUTFChars(prompt_value, nullptr);
    if (!prompt_chars) return env->NewStringUTF("");
    const std::string prompt(prompt_chars);
    env->ReleaseStringUTFChars(prompt_value, prompt_chars);

    std::lock_guard<std::mutex> lock(g_mutex);
    if (!g_model || prompt.empty() || prompt.size() > 16000 || max_tokens < 1 || max_tokens > 256) {
        return env->NewStringUTF("AI is not ready, or the prompt/output limit was exceeded.");
    }

    auto context_params = llama_context_default_params();
    context_params.n_ctx = 2048;
    context_params.n_batch = 256;
    const unsigned int hw = std::max(2u, std::thread::hardware_concurrency());
    context_params.n_threads = static_cast<int32_t>(std::min(4u, hw));
    context_params.n_threads_batch = context_params.n_threads;
    llama_context * ctx = llama_init_from_model(g_model, context_params);
    if (!ctx) return env->NewStringUTF("Could not allocate model context. Close other apps and try again.");

    const llama_vocab * vocab = llama_model_get_vocab(g_model);
    std::vector<llama_token> tokens(prompt.size() + 16);
    int32_t token_count = llama_tokenize(vocab, prompt.c_str(), static_cast<int32_t>(prompt.size()),
                                         tokens.data(), static_cast<int32_t>(tokens.size()), true, true);
    if (token_count < 0) {
        tokens.resize(static_cast<size_t>(-token_count));
        token_count = llama_tokenize(vocab, prompt.c_str(), static_cast<int32_t>(prompt.size()),
                                     tokens.data(), static_cast<int32_t>(tokens.size()), true, true);
    }
    if (token_count <= 0 || static_cast<uint32_t>(token_count + max_tokens) >= llama_n_ctx(ctx)) {
        llama_free(ctx);
        return env->NewStringUTF("Prompt is too long for the available 2048-token context.");
    }
    tokens.resize(static_cast<size_t>(token_count));
    llama_batch batch = llama_batch_get_one(tokens.data(), token_count);
    if (llama_decode(ctx, batch) != 0) {
        llama_free(ctx);
        return env->NewStringUTF("The model could not process this prompt.");
    }

    auto sampler_params = llama_sampler_chain_default_params();
    llama_sampler * sampler = llama_sampler_chain_init(sampler_params);
    llama_sampler_chain_add(sampler, llama_sampler_init_top_k(40));
    llama_sampler_chain_add(sampler, llama_sampler_init_top_p(0.9f, 1));
    llama_sampler_chain_add(sampler, llama_sampler_init_temp(0.7f));
    llama_sampler_chain_add(sampler, llama_sampler_init_dist(LLAMA_DEFAULT_SEED));

    std::string output;
    for (int i = 0; i < max_tokens; ++i) {
        const llama_token token = llama_sampler_sample(sampler, ctx, -1);
        if (llama_vocab_is_eog(vocab, token)) break;
        std::vector<char> piece(256);
        int32_t piece_size = llama_token_to_piece(vocab, token, piece.data(), static_cast<int32_t>(piece.size()), 0, false);
        if (piece_size < 0) {
            piece.resize(static_cast<size_t>(-piece_size));
            piece_size = llama_token_to_piece(vocab, token, piece.data(), static_cast<int32_t>(piece.size()), 0, false);
        }
        if (piece_size > 0) output.append(piece.data(), static_cast<size_t>(piece_size));
        llama_token next = token;
        llama_batch next_batch = llama_batch_get_one(&next, 1);
        if (llama_decode(ctx, next_batch) != 0) break;
    }
    llama_sampler_free(sampler);
    llama_free(ctx);
    return env->NewStringUTF(output.c_str());
}

extern "C" JNIEXPORT void JNICALL
Java_com_aiit_owner_NativeLlm_nativeUnloadModel(JNIEnv *, jobject) {
    std::lock_guard<std::mutex> lock(g_mutex);
    release_model();
}
