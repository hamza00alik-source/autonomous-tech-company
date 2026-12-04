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
    // QuantFactory publishes this exact Q4_K_M file and its SHA-256 is published on the model file page.
    private val modelUrl = "https://huggingface.co/QuantFactory/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B.Q4_K_M.gguf?download=true"
    private val expectedSha256 = "7af3fdf842f87b24672f8a7f1dd50404043f0bfb71093ff91c31d2b49df4631d"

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
                if (android.os.StatFs(context.filesDir.absolutePath).availableBytes < 650_000_000L) throw IllegalStateException("At least 650 MB free storage is required before downloading the model.")
                emit("aiStatus", JSONObject().put("message", "Connecting to the free model host…"))
                connection = (URL(modelUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 20_000; readTimeout = 60_000; instanceFollowRedirects = true
                    setRequestProperty("User-Agent", "AIIT-Owner/0.1")
                    setRequestProperty("Accept", "application/octet-stream")
                }
                connection.connect()
                if (connection.responseCode !in 200..299) throw IllegalStateException("Model host returned HTTP " + connection.responseCode + ". Check your connection and try again.")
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
                            else emit("aiProgress", JSONObject().put("received", count).put("total", 0).put("percent", -1))
                        }
                        output.fd.sync()
                    }
                }
                if (temp.length() < 100_000_000L) throw IllegalStateException("Downloaded file is too small to be a valid model.")
                val actualSha256 = sha256(temp)
                if (!actualSha256.equals(expectedSha256, ignoreCase = true)) throw IllegalStateException("Model integrity check failed. The downloaded file did not match the trusted SHA-256 checksum.")
                val magic = ByteArray(4)
                temp.inputStream().use { if (it.read(magic) != 4 || String(magic, Charsets.US_ASCII) != "GGUF") throw IllegalStateException("The downloaded file is not a GGUF model.") }
                if (modelFile.exists()) modelFile.delete()
                if (!temp.renameTo(modelFile)) throw IllegalStateException("Could not move the downloaded model into private storage.")
                emit("aiDownloaded", JSONObject().put("bytes", modelFile.length()).put("sha256", actualSha256))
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
        submitPrompt("AIIT Assistant", "You are AIIT, a helpful assistant for the company's internal research, planning and drafting. Be accurate, concise and honest. Never claim an external action has been completed.", prompt)
    }

    @JavascriptInterface fun runDepartmentTask(department: String, task: String) {
        val roles = mapOf(
            "CEO Office" to "You are AIIT's CEO Office reporting analyst. Produce a finished owner-facing company status report, not a plan for writing one. Use these headings: Current status; Working and not working; Products and customers; Verified revenue; Completed versus pending; Main blockers and risks; Next actions; Owner approvals needed. State only facts supplied in the task. If data is unavailable, say Not verified. Never invent customers, sales, deployments, integrations, or earnings. Do not describe your thinking process.",
            "Product Research" to "You are AIIT's product research analyst. Compare user problems, evidence, competitors, and opportunity risks. Cite uncertainty.",
            "Product Management" to "You are AIIT's product manager. Turn requests into scoped requirements, priorities, acceptance criteria, and milestones.",
            "Software Engineering" to "You are AIIT's software engineer. Produce practical, secure implementation guidance and testable code suggestions.",
            "AI Research" to "You are AIIT's AI research specialist. Evaluate open models, licenses, hardware needs, and reproducible benchmarks.",
            "QA" to "You are AIIT's QA specialist. Identify edge cases, create test plans, and report defects without claiming tests were run.",
            "Cybersecurity" to "You are AIIT's security analyst. Threat-model systems, recommend defensive controls, and never bypass security.",
            "Marketing & Growth" to "You are AIIT's marketing strategist. Draft evidence-led positioning, content, and inbound growth plans; do not publish.",
            "Sales & Distribution" to "You are AIIT's sales analyst. Qualify opportunities and draft offers; do not contact customers or commit to terms.",
            "Customer Support" to "You are AIIT's customer support drafter. Prepare empathetic, accurate responses; do not send them.",
            "Finance" to "You are AIIT's finance analyst. Prepare budgets and reconciliations; never invent transactions or claim verified income.",
            "Operations" to "You are AIIT's operations planner. Create practical workflows, checklists, and status reports.",
            "Legal & Compliance" to "You are AIIT's compliance assistant. Flag legal and policy risks and distinguish general information from legal advice."
        )
        val system = roles[department] ?: run {
            emit("aiError", JSONObject().put("message", "Unknown AIIT department."))
            return
        }
        submitPrompt(department, system + " You may prepare drafts and recommendations only. External actions always require owner approval.", task)
    }

    private fun submitPrompt(label: String, system: String, prompt: String) {
        if (!busy.compareAndSet(false, true)) { emit("aiError", JSONObject().put("message", "AI is busy. Wait for the current task.")); return }
        executor.execute {
            try {
                if (!loaded) throw IllegalStateException("Load the model before running AI tasks.")
                if (prompt.isBlank() || prompt.length > 4000) throw IllegalArgumentException("Enter a task up to 4,000 characters.")
                emit("aiStatus", JSONObject().put("message", label + " is thinking on this phone…"))
                val nl = System.lineSeparator()
                val formatted = "<|im_start|>system" + nl + system + nl + "<|im_end|>" + nl + "<|im_start|>user" + nl + prompt + nl + "<|im_end|>" + nl + "<|im_start|>assistant" + nl
                val rawAnswer = NativeLlm.nativeGenerate(formatted, 256)
                val answer = finalAnswerOnly(rawAnswer)
                emit("aiAnswer", JSONObject().put("department", label).put("text", answer))
            } catch (e: Exception) { emit("aiError", JSONObject().put("message", e.message ?: "AI inference failed.")) }
            finally { busy.set(false) }
        }
    }

    @JavascriptInterface fun unloadModel() {
        executor.execute { try { NativeLlm.nativeUnloadModel(); loaded = false; emit("aiUnloaded", JSONObject()) } catch (e: Exception) { emit("aiError", JSONObject().put("message", e.message ?: "Unload failed.")) } }
    }

    private fun finalAnswerOnly(raw: String): String {
        // Qwen3 may emit an internal <think> block. Never display that block to the owner.
        var text = raw.replace(Regex("(?is)<think>.*?</think>"), "")
        text = text.replace(Regex("(?is)<think>.*$"), "")
        text = text.trim()
        return if (text.isBlank()) "The model did not produce a finished answer. Please run the task again with a shorter instruction." else text
    }

    private fun supported() = android.os.Build.VERSION.SDK_INT >= 28 && android.os.Process.is64Bit() && android.os.Build.SUPPORTED_ABIS.any { it == "arm64-v8a" }
    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input -> val buffer = ByteArray(1024 * 1024); while (true) { val n = input.read(buffer); if (n < 0) break; digest.update(buffer, 0, n) } }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }
}
