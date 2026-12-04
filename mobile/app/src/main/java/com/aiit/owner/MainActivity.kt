package com.aiit.owner

import android.app.Activity
import android.app.ActivityManager
import android.os.Build
import android.os.StatFs
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.JsResult
import android.webkit.WebChromeClient
import android.app.AlertDialog
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject

class MainActivity : Activity() {
 private lateinit var web: WebView
 private lateinit var aiBridge: AiModelBridge
 private lateinit var appUpdater: AppUpdater
 private lateinit var researchBridge: PublicResearchBridge
 private var pendingBackup: String? = null
 private val createBackupRequest = 4101
 private val openBackupRequest = 4102

 inner class OwnerBridge {
  @JavascriptInterface fun getDeviceInfo(): String {
   val memory = ActivityManager.MemoryInfo()
   (getSystemService(ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(memory)
   val storage = StatFs(filesDir.absolutePath)
   val supports = Build.VERSION.SDK_INT >= 28 && android.os.Process.is64Bit() && Build.SUPPORTED_ABIS.any { it == "arm64-v8a" }
   return JSONObject().apply {
    put("manufacturer", Build.MANUFACTURER ?: "Android"); put("model", Build.MODEL ?: "Unknown device")
    put("androidRelease", Build.VERSION.RELEASE ?: "Unknown"); put("apiLevel", Build.VERSION.SDK_INT)
    put("abis", Build.SUPPORTED_ABIS.joinToString(", ")); put("is64Bit", android.os.Process.is64Bit())
    put("localLlamaRuntimeSupported", supports)
    put("localLlamaRuntimeReason", if (supports) "Android version and CPU architecture meet the native runtime baseline." else "The on-device runtime requires Android 9+ and 64-bit ARM (arm64-v8a).")
    put("totalRamBytes", memory.totalMem); put("availableRamBytes", memory.availMem); put("availableStorageBytes", storage.availableBytes)
   }.toString()
  }
  @JavascriptInterface fun exportBackup(json: String) {
   pendingBackup = json
   runOnUiThread {
    val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply { addCategory(Intent.CATEGORY_OPENABLE); type = "application/json"; putExtra(Intent.EXTRA_TITLE, "aiit-backup.json") }
    startActivityForResult(intent, createBackupRequest)
   }
  }
  @JavascriptInterface fun importBackup() {
   runOnUiThread {
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply { addCategory(Intent.CATEGORY_OPENABLE); type = "application/json"; addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION) }
    startActivityForResult(intent, openBackupRequest)
   }
  }
 }

 override fun onCreate(savedInstanceState: Bundle?) {
  super.onCreate(savedInstanceState)
  web = WebView(this)
  web.settings.javaScriptEnabled = true; web.settings.domStorageEnabled = true
  web.settings.allowFileAccess = true; web.settings.allowContentAccess = false
  web.settings.allowFileAccessFromFileURLs = false; web.settings.allowUniversalAccessFromFileURLs = false
  web.addJavascriptInterface(OwnerBridge(), "AndroidBridge")
  researchBridge = PublicResearchBridge { name, payload -> runOnUiThread { if (::web.isInitialized) web.evaluateJavascript("window.onResearchEvent && window.onResearchEvent(" + JSONObject.quote(name) + "," + payload.toString() + ")", null) } }
  web.addJavascriptInterface(researchBridge, "ResearchBridge")
  appUpdater = AppUpdater(this) { name, payload -> runOnUiThread { if (::web.isInitialized) web.evaluateJavascript("window.onUpdateEvent && window.onUpdateEvent(" + JSONObject.quote(name) + "," + payload.toString() + ")", null) } }
  web.addJavascriptInterface(appUpdater, "UpdateBridge")
  aiBridge = AiModelBridge(this) { name, payload ->
   runOnUiThread { if (::web.isInitialized) web.evaluateJavascript("window.onAiEvent && window.onAiEvent(" + JSONObject.quote(name) + "," + payload.toString() + ")", null) }
  }
  web.addJavascriptInterface(aiBridge, "AiBridge")
  web.webChromeClient = object : WebChromeClient() {
   override fun onJsAlert(view: WebView, url: String, message: String, result: JsResult): Boolean {
    AlertDialog.Builder(this@MainActivity).setMessage(message).setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
     .setOnCancelListener { result.cancel() }.show()
    return true
   }
   override fun onJsConfirm(view: WebView, url: String, message: String, result: JsResult): Boolean {
    AlertDialog.Builder(this@MainActivity).setMessage(message)
     .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
     .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }
     .setOnCancelListener { result.cancel() }.show()
    return true
   }
  }
  web.webViewClient = object : WebViewClient() {
   override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
    val uri = request.url
    if (uri.scheme == "https" || uri.scheme == "http") { startActivity(Intent(Intent.ACTION_VIEW, uri)); return true }
    return true
   }
  }
  setContentView(web)
  web.loadUrl("file:///android_asset/index.html")
 }

 @Deprecated("Deprecated for broad device compatibility")
 override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
  super.onActivityResult(requestCode, resultCode, data)
  if (resultCode != RESULT_OK || data?.data == null) { pendingBackup = null; return }
  val uri: Uri = data.data!!
  when (requestCode) {
   createBackupRequest -> {
    val json = pendingBackup ?: return
    try { contentResolver.openOutputStream(uri)?.use { it.write(json.toByteArray(Charsets.UTF_8)) }; web.evaluateJavascript("document.getElementById('backupStatus').textContent='Backup saved successfully.';", null) }
    catch (_: Exception) { web.evaluateJavascript("document.getElementById('backupStatus').textContent='Could not save backup. Please try again.';", null) }
    finally { pendingBackup = null }
   }
   openBackupRequest -> {
    try { val json = contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""; web.evaluateJavascript("window.importBackupFromNative(" + JSONObject.quote(json) + ");", null) }
    catch (_: Exception) { web.evaluateJavascript("document.getElementById('backupStatus').textContent='Could not read this backup file.';", null) }
   }
  }
 }

 override fun onDestroy() {
  if (::appUpdater.isInitialized) appUpdater.close()
  if (::researchBridge.isInitialized) researchBridge.close()
  if (::aiBridge.isInitialized) aiBridge.unloadModel()
  if (::web.isInitialized) web.destroy()
  super.onDestroy()
 }
}
