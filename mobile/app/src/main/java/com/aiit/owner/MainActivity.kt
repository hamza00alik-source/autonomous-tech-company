package com.aiit.owner

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient

class MainActivity : Activity() {
 private lateinit var web: WebView
 override fun onCreate(savedInstanceState: Bundle?) {
  super.onCreate(savedInstanceState)
  web = WebView(this)
  web.settings.javaScriptEnabled = true
  web.settings.domStorageEnabled = true
  web.settings.allowFileAccess = true
  web.settings.allowContentAccess = false
  web.settings.allowFileAccessFromFileURLs = false
  web.settings.allowUniversalAccessFromFileURLs = false
  web.webViewClient = object : WebViewClient() {
   override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
    val uri = request.url
    if (uri.scheme == "https" || uri.scheme == "http") {
     startActivity(Intent(Intent.ACTION_VIEW, uri))
     return true
    }
    return true
   }
  }
  setContentView(web)
  web.loadUrl("file:///android_asset/index.html")
 }
 override fun onDestroy() { if (::web.isInitialized) web.destroy(); super.onDestroy() }
}
