package com.aiit.owner

import android.app.Activity
import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.webkit.JavascriptInterface
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

class AppUpdater(private val activity: Activity, private val emit: (String, JSONObject) -> Unit) {
    private var latestApkUrl: String? = null
    private var downloadId: Long = -1L
    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.action == DownloadManager.ACTION_DOWNLOAD_COMPLETE &&
                intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L) == downloadId) {
                installDownloadedApk()
            }
        }
    }

    init {
        val filter = IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
        if (Build.VERSION.SDK_INT >= 33) activity.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
        else activity.registerReceiver(receiver, filter)
    }

    @JavascriptInterface
    fun checkForUpdates() {
        Thread {
            var connection: HttpURLConnection? = null
            try {
                connection = URL("https://api.github.com/repos/hamza00alik-source/autonomous-tech-company/releases/latest")
                    .openConnection() as HttpURLConnection
                connection.connectTimeout = 15000
                connection.readTimeout = 15000
                connection.setRequestProperty("Accept", "application/vnd.github+json")
                connection.setRequestProperty("User-Agent", "AIIT-Android-Updater")
                if (connection.responseCode !in 200..299) error("GitHub update check failed (HTTP ${connection.responseCode}).")
                val release = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
                val assets = release.optJSONArray("assets") ?: error("No APK is attached to the latest release.")
                var found: String? = null
                for (i in 0 until assets.length()) {
                    val asset = assets.optJSONObject(i) ?: continue
                    if (asset.optString("name") == "AIIT.apk") found = asset.optString("browser_download_url")
                }
                val url = found ?: error("The latest release does not contain AIIT.apk.")
                if (!url.startsWith("https://github.com/hamza00alik-source/autonomous-tech-company/releases/download/")) {
                    error("The update download address is not trusted.")
                }
                latestApkUrl = url
                val installed = activity.packageManager.getPackageInfo(activity.packageName, 0)
                val installedCode = if (Build.VERSION.SDK_INT >= 28) installed.longVersionCode else installed.versionCode.toLong()
                val tag = release.optString("tag_name", "")
                val parts = tag.removePrefix("v").split(".").mapNotNull { it.toLongOrNull() }; val releaseCode = if (parts.size >= 3) parts[0] * 10000L + parts[1] * 100L + parts[2] else -1L
                val data = JSONObject().put("tag", tag).put("currentVersion", installed.versionName ?: "")
                    .put("currentVersionCode", installedCode).put("htmlUrl", release.optString("html_url"))
                if (releaseCode > installedCode) emit("updateAvailable", data)
                else emit("upToDate", data)
            } catch (e: Exception) {
                emit("updateError", JSONObject().put("message", e.message ?: "Could not check for updates."))
            } finally { connection?.disconnect() }
        }.start()
    }

    @JavascriptInterface
    fun downloadAndInstall() {
        activity.runOnUiThread {
            try {
                val url = latestApkUrl ?: error("Check for updates first.")
                val existingApk = File(activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "AIIT-update.apk")
                if (existingApk.isFile && existingApk.length() > 1_000_000L) {
                    val existingInfo = activity.packageManager.getPackageArchiveInfo(existingApk.absolutePath, 0)
                    val installedInfo = activity.packageManager.getPackageInfo(activity.packageName, 0)
                    val installedCode = if (Build.VERSION.SDK_INT >= 28) installedInfo.longVersionCode else installedInfo.versionCode.toLong()
                    val existingCode = if (existingInfo == null) -1L else if (Build.VERSION.SDK_INT >= 28) existingInfo.longVersionCode else existingInfo.versionCode.toLong()
                    if (existingInfo?.packageName == activity.packageName && existingCode > installedCode) {
                        installDownloadedApk()
                        return@runOnUiThread
                    }
                    existingApk.delete()
                }
                val request = DownloadManager.Request(Uri.parse(url))
                    .setTitle("AIIT app update")
                    .setDescription("Downloading the latest AIIT APK")
                    .setMimeType("application/vnd.android.package-archive")
                    .setAllowedOverMetered(true)
                    .setAllowedOverRoaming(false)
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    .setDestinationInExternalFilesDir(activity, Environment.DIRECTORY_DOWNLOADS, "AIIT-update.apk")
                downloadId = (activity.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).enqueue(request)
                emit("updateDownloading", JSONObject().put("message", "Downloading the official AIIT update."))
            } catch (e: Exception) {
                emit("updateError", JSONObject().put("message", e.message ?: "Could not start the update download."))
            }
        }
    }

    private fun installDownloadedApk() {
        try {
            // A cached APK may be retried after the user returns from Android's install-permission screen
            // or after the app process restarts. In those cases there is no active DownloadManager ID.
            if (downloadId >= 0L) {
                val manager = activity.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                manager.query(DownloadManager.Query().setFilterById(downloadId)).use { cursor ->
                    if (!cursor.moveToFirst() || cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)) != DownloadManager.STATUS_SUCCESSFUL) {
                        error("The update download failed. Please retry.")
                    }
                }
            }
            val apk = File(activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "AIIT-update.apk")
            if (!apk.isFile || apk.length() < 1_000_000L) error("The downloaded APK is incomplete.")
            val info = activity.packageManager.getPackageArchiveInfo(apk.absolutePath, PackageManager.GET_META_DATA)
                ?: error("The downloaded file is not a valid APK.")
            if (info.packageName != activity.packageName) error("The downloaded APK is not AIIT.")
            val installed = activity.packageManager.getPackageInfo(activity.packageName, 0)
            val oldCode = if (Build.VERSION.SDK_INT >= 28) installed.longVersionCode else installed.versionCode.toLong()
            val newCode = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
            if (newCode <= oldCode) error("The downloaded app is not newer than the installed version.")
            if (Build.VERSION.SDK_INT >= 26 && !activity.packageManager.canRequestPackageInstalls()) {
                val settings = Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + activity.packageName))
                activity.startActivity(settings)
                emit("installPermissionNeeded", JSONObject().put("message", "Allow AIIT to install apps, return to AIIT, then tap Download and install update again."))
                return
            }
            val uri = FileProvider.getUriForFile(activity, activity.packageName + ".fileprovider", apk)
            val install = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, "application/vnd.android.package-archive")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            emit("installReady", JSONObject().put("message", "Android installer opened. Confirm the update to finish."))
            activity.startActivity(install)
        } catch (e: Exception) {
            emit("updateError", JSONObject().put("message", e.message ?: "Could not install the update."))
        }
    }

    fun close() {
        try { activity.unregisterReceiver(receiver) } catch (_: Exception) {}
    }
}
