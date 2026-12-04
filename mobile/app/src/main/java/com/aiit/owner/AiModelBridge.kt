package com.aiit.owner

import android.app.ActivityManager
import android.content.Context
import android.webkit.JavascriptInterface
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import org.json.JSONObject

class AiModelBridge(private val context: Context, private val emit: (String, JSONObject) -> Unit) {
    private val executor = Executors.newSingleThreadExecutor()
    private val busy = AtomicBoolean(false)
    @Volatile private var loaded = false
    private val modelsDir = File(context.filesDir, "models").apply { mkdirs() }
    private val modelFile = File(modelsDir, "qwen3-0.6b-q4_k_m.gguf")
    private val modelUrl = "https://huggingface.co/tensorblock/Qwen_Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf"

    @JavascriptInterface fun status(): String {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memory = ActivityManager.MemoryInfo()
        am.getMemoryInfo(memory)
        return JSONObject().put("modelName", "Qwen3-0.6B-Instruct Q4_K_M")
            .put("downloaded", modelFile.exists() && modelFile.length() > 100_000_000L)
            .put("modelBytes", if (modelFile.exists()) modelFile.length() else 0)
            .put("loaded", loaded).put("busy", busy.get())
            .put("availableRamBytes", memory.availMem)
            .put("availableStorageBytes", android.os.StatFs(context.filesDir.absolutePath).availableBytes)
            .put("runtimeSupported", android.os.Build.VERSION.SDK_INT >= 28 && android.os.Process.is64Bit() && android.os.Build.SUPPORTED_ABIS.any { it == "arm64-v8a" })
            .toString()
    }

    @JavascriptInterface fun downloadModel() {
        if (!busy.compareAndSet(false, true)) { emit("aiError", JSONObject().put("message", "AI is already busy.")); return }
        executor.execute {
            var connection: HttpURLConnection? = null
            val temp = File(modelsDir, modelFile.name + ".part")
            try {
                emit("aiStatus", JSONObject().put("message", "Connecting to the free model host…"))
                connection = (URL(modelUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 20_000; readTimeout = 60_000; instanceFollowRedirects = true
                    setRequestProperty("User-Agent", "AIIT-Owner/0.1")
                }
                connection.connect()
                if (connection.responseCode !in 200..299) throw IllegalStateException("Model download failed: HTTP " + connection.responseCode)
                val total = connection.contentLengthLong
                connection.inputStream.use { input ->
                    FileOutputStream(temp).use { output ->
                        val buffer = ByteArray(1024 * 512)
                        var count: Long = 0
                        while (true) {
                            val n = input.read(buffer)
                            if (n < 0) break
                            output.write(buffer, 0, n); count += n
                            if (total > 0) emit("aiProgress", JSONObject().put("received", count).put("total", total).put("percent", (count * 100 / total).toInt()))
                        }
                        output.fd.sync()
                    }
                }
                if (temp.length() < 100_000_000L) throw IllegalStateException("Downloaded file is too small to be a valid model.")
                val magic = ByteArray(4)
                temp.inputStream().use { if (it.read(magic) != 4 || String(magic, Charsets.US_ASCII) != "GGUF") throw IllegalStateException("The downloaded file is not a GGUF model.") }
                if (modelFile.exists()) modelFile.delete()
                if (!temp.renameTo(modelFile)) throw IllegalStateException("Could not move the downloaded model into private storage.")
                emit("aiDownloaded", JSONObject().put("bytes", modelFile.length()).put("sha256", sha256(modelFile)))
            } catch (e: Exception) {
                temp.delete()
                emit("aiError", JSONObject().put("message", e.message ?: "Model download failed."))
            } finally {
                connection?.disconnect(); busy.set(false)
            }
        }
    }

    @JavascriptInterface fun loadModel() {
        if (!busy.compareAndSet(false, true)) { emit("aiError", JSONObject().put("message", "AI is already busy.")); return }
        executor.execute {
            try {
                if (!supported()) throw IllegalStateException("This phone does not meet the Android 9+ / arm64-v8a runtime requirement.")
                if (!modelFile.exists()) throw IllegalStateException("Download the model first.")
                val am = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
                val memory = ActivityManager.MemoryInfo(); am.getMemoryInfo(memory)
                if (memory.availMem < 1_200_000_000L) throw IllegalStateException("Not enough free RAM. Close other apps and try again; at least 1.2 GB free is required.")
                if (android.os.StatFs(context.filesDir.absolutePath).availableBytes < 350_000_000L) throw IllegalStateException("At least 350 MB free storage is required for runtime files.")
                emit("aiStatus", JSONObject().put("message", "Loading the model into phone memory. This can take a while…"))
                loaded = NativeLlm.nativeLoadModel(modelFile.absolutePath)
                if (!loaded) throw IllegalStateException("The native runtime could not load this model. Check device compatibility and available memory.")
                emit("aiReady", JSONObject().put("model", "Qwen3-0.6B-Instruct Q4_K_M"))
            } catch (e: Exception) { loaded = false; emit("aiError", JSONObject().put("message", e.message ?: "Model load failed.")) }
            finally { busy.set(false) }
        }
    }

    @JavascriptInterface fun generate(prompt: String) {
        if (!busy.compareAndSet(false, true)) { emit("aiError", JSONObject().put("message", "AI is busy. Wait for the current task.")); return }
        executor.execute {
            try {
                if (!loaded) throw IllegalStateException("Load the model before chatting.")
                if (prompt.isBlank() || prompt.length > 4000) throw IllegalArgumentException("Enter a prompt up to 4,000 characters.")
                emit("aiStatus", JSONObject().put("message", "AI is thinking on this phone…"))
                val formatted = "<|im_start|>system\nYou are AIIT, a helpful assistant for the company's internal research, planning and drafting. Be accurate, concise and honest. Never claim an external action has been completed.\n<|im_end|>\n<|im_start|>user\n" + prompt + "\n<|im_end|>\n<|im_start|>assistant\n"
                val answer = NativeLlm.nativeGenerate(formatted, 160)
                emit("aiAnswer", JSONObject().put("text", answer))
            } catch (e: Exception) { emit("aiError", JSONObject().put("message", e.message ?: "AI inference failed.")) }
            finally { busy.set(false) }
        }
    }

    @JavascriptInterface fun unloadModel() {
        executor.execute { try { NativeLlm.nativeUnloadModel(); loaded = false; emit("aiUnloaded", JSONObject()) } catch (e: Exception) { emit("aiError", JSONObject().put("message", e.message ?: "Unload failed.")) } }
    }

    private fun supported() = android.os.Build.VERSION.SDK_INT >= 28 && android.os.Process.is64Bit() && android.os.Build.SUPPORTED_ABIS.any { it == "arm64-v8a" }
    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input -> val buffer = ByteArray(1024 * 1024); while (true) { val n = input.read(buffer); if (n < 0) break; digest.update(buffer, 0, n) } }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }
}
