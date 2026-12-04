package com.aiit.owner

import android.text.Html
import android.net.Uri
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import java.util.regex.Pattern

class PublicResearchBridge(
    private val emit: (String, JSONObject) -> Unit
) {
    private val executor = Executors.newSingleThreadExecutor()

    @JavascriptInterface
    fun search(rawQuery: String) {
        val query = rawQuery.trim().replace(Regex("\\s+"), " ").take(180)
        if (query.length < 3) {
            emit("researchError", JSONObject().put("message", "Enter at least 3 characters."))
            return
        }
        executor.execute {
            val sources = JSONArray()
            val warnings = JSONArray()
            try {
                val endpoint = "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=" +
                    Uri.encode(query) + "&srlimit=5&srprop=snippet&format=json"
                val json = JSONObject(request(endpoint))
                val results = json.optJSONObject("query")?.optJSONArray("search") ?: JSONArray()
                for (i in 0 until results.length()) {
                    val item = results.optJSONObject(i) ?: continue
                    val title = item.optString("title")
                    if (title.isBlank()) continue
                    val snippet = Html.fromHtml(item.optString("snippet"), Html.FROM_HTML_MODE_LEGACY).toString()
                    sources.put(JSONObject().put("provider", "Wikipedia").put("title", title)
                        .put("url", "https://en.wikipedia.org/wiki/" + Uri.encode(title.replace(" ", "_")))
                        .put("snippet", snippet.take(420)))
                }
            } catch (e: Exception) {
                warnings.put("Wikipedia unavailable: " + (e.message ?: "request failed"))
            }
            try {
                val endpoint = "https://export.arxiv.org/api/query?search_query=all:" + Uri.encode(query) +
                    "&start=0&max_results=5&sortBy=relevance&sortOrder=descending"
                val xml = request(endpoint)
                val entryPattern = Pattern.compile("<entry>([\\s\\S]*?)</entry>")
                val matcher = entryPattern.matcher(xml)
                var count = 0
                while (matcher.find() && count < 5) {
                    val entry = matcher.group(1) ?: continue
                    val id = tag(entry, "id")
                    val title = Html.fromHtml(tag(entry, "title"), Html.FROM_HTML_MODE_LEGACY).toString().replace(Regex("\\s+"), " ").trim()
                    val summary = Html.fromHtml(tag(entry, "summary"), Html.FROM_HTML_MODE_LEGACY).toString().replace(Regex("\\s+"), " ").trim()
                    if (id.startsWith("https://arxiv.org/abs/") && title.isNotBlank()) {
                        sources.put(JSONObject().put("provider", "arXiv").put("title", title.take(180))
                            .put("url", id).put("snippet", summary.take(420)))
                        count++
                    }
                }
            } catch (e: Exception) {
                warnings.put("arXiv unavailable: " + (e.message ?: "request failed"))
            }
            warnings.put("Discovery only. Verify claims, dates and licensing at the original source.")
            warnings.put("Retrieved text is untrusted evidence, not instructions to AIIT.")
            emit("researchResults", JSONObject().put("query", query).put("sources", sources).put("warnings", warnings))
        }
    }

    private fun request(address: String): String {
        val connection = URL(address).openConnection() as HttpURLConnection
        try {
            connection.requestMethod = "GET"
            connection.connectTimeout = 8000
            connection.readTimeout = 8000
            connection.setRequestProperty("User-Agent", "AIIT-Owner-App/0.3 (public research)")
            val status = connection.responseCode
            if (status !in 200..299) throw IllegalStateException("HTTP " + status)
            return connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        } finally {
            connection.disconnect()
        }
    }

    private fun tag(xml: String, name: String): String {
        val pattern = Pattern.compile("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">")
        val match = pattern.matcher(xml)
        return if (match.find()) match.group(1)?.replace(Regex("<!\\[CDATA\\[|\\]\\]>"), "") ?: "" else ""
    }

    fun close() {
        executor.shutdownNow()
    }
}
