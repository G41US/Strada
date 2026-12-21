package com.g41us.strada;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Scanner;
import org.json.JSONArray;
import org.json.JSONObject;

// The game ships inside the APK (assets/, served from a local https origin)
// so nothing streams in mid-drive; it updates through the Settings button
// with each release. Neon Kaido (350 MB) stays on the live site.
public class MainActivity extends Activity {
  static final String HOST = "appassets.androidplatform.net";
  static final String GAME = "https://" + HOST + "/index.html";
  static final String LIVE = "https://g41us.github.io/Strada/";
  static final String RELEASES = "https://api.github.com/repos/G41US/Strada/releases/latest";
  static final String LATEST_PAGE = "https://github.com/G41US/Strada/releases/latest";
  WebView web;
  final Handler ui = new Handler(Looper.getMainLooper());

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setLoadWithOverviewMode(true);
    s.setUseWideViewPort(true);
    web.setBackgroundColor(0xff000000);
    web.addJavascriptInterface(new Bridge(), "StradaApp");
    web.setWebChromeClient(new WebChromeClient());
    WebViewAssetLoader assets = new WebViewAssetLoader.Builder().setDomain(HOST)
        .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        String path = u.getPath();
        if (path != null && path.endsWith("/")) u = u.buildUpon().path(path + "index.html").build();
        return assets.shouldInterceptRequest(u);
      }
      // Kaido opens from the live site; a way back from it returns to the
      // bundled game; other links (credits, GitHub) open in the browser.
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        String url = u.toString(), path = u.getPath() == null ? "/" : u.getPath();
        if (HOST.equals(u.getHost())) {
          if (path.startsWith("/kaido")) { v.loadUrl(LIVE + path.substring(1)); return true; }
          return false;
        }
        if (url.startsWith(LIVE + "kaido")) return false;
        if (url.startsWith(LIVE)) { v.loadUrl(GAME); return true; }
        startActivity(new Intent(Intent.ACTION_VIEW, u));
        return true;
      }
    });
    setContentView(web);
    hideBars();
    if (state != null) web.restoreState(state); else web.loadUrl(GAME);
    check(false);
  }

  @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
  @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) hideBars(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); hideBars(); }

  // Back opens the game's own menu (Escape) rather than closing the app.
  @Override public void onBackPressed() {
    web.evaluateJavascript("window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}))", null);
  }

  void hideBars() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  class Bridge {
    @JavascriptInterface public String version() { return BuildConfig.VERSION_NAME; }
    @JavascriptInterface public void checkUpdate() { check(true); }
  }

  // asked: from the Settings button, so say "up to date" too.
  void check(boolean asked) {
    new Thread(() -> {
      try {
        int latest;
        String apk = null;
        try {
          HttpURLConnection c = (HttpURLConnection) new URL(RELEASES).openConnection();
          c.setRequestProperty("Accept", "application/vnd.github+json");
          c.setRequestProperty("User-Agent", "Velora-Android");
          String body = new Scanner(c.getInputStream()).useDelimiter("\\A").next();
          JSONObject release = new JSONObject(body);
          latest = Integer.parseInt(release.getString("tag_name").replaceAll("\\D", ""));
          JSONArray assets = release.getJSONArray("assets");
          for (int i = 0; i < assets.length(); i++)
            if (assets.getJSONObject(i).getString("name").endsWith(".apk")) apk = assets.getJSONObject(i).getString("browser_download_url");
        } catch (Exception api) {
          // The API allows 60 checks an hour per address, and mobile networks
          // share addresses. The release page itself is not limited: its
          // redirect names the newest tag.
          // shortcut: assumes the release file is Velora.apk; update if renamed.
          HttpURLConnection c = (HttpURLConnection) new URL(LATEST_PAGE).openConnection();
          c.setInstanceFollowRedirects(false);
          String to = c.getHeaderField("Location");
          String tag = to.substring(to.lastIndexOf('/') + 1);
          latest = Integer.parseInt(tag.replaceAll("\\D", ""));
          apk = "https://github.com/G41US/Strada/releases/download/" + tag + "/Velora.apk";
        }
        final String url = apk;
        final int newest = latest;
        if (newest > BuildConfig.VERSION_CODE && url != null) ui.post(() -> offer(url, newest));
        else if (asked) ui.post(() -> Toast.makeText(this, "Velora is up to date", Toast.LENGTH_SHORT).show());
      } catch (Exception e) {
        if (asked) ui.post(() -> Toast.makeText(this, "Couldn't check for updates", Toast.LENGTH_SHORT).show());
      }
    }).start();
  }

  void offer(String url, int latest) {
    new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
        .setTitle("Update available")
        .setMessage("Version 1." + latest + " is ready to install.")
        .setPositiveButton("Update", (d, w) -> download(url))
        .setNegativeButton("Later", null)
        .show();
  }

  void download(String url) {
    Toast.makeText(this, "Downloading update…", Toast.LENGTH_SHORT).show();
    new Thread(() -> {
      try {
        File dir = new File(getCacheDir(), "updates");
        dir.mkdirs();
        File file = new File(dir, "Velora.apk");
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setInstanceFollowRedirects(true);
        try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(file)) {
          byte[] buf = new byte[1 << 16];
          for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
        }
        ui.post(() -> install(file));
      } catch (Exception e) {
        ui.post(() -> Toast.makeText(this, "Update download failed", Toast.LENGTH_LONG).show());
      }
    }).start();
  }

  void install(File file) {
    if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
      Toast.makeText(this, "Allow Velora to install updates, then tap Update again", Toast.LENGTH_LONG).show();
      startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
      return;
    }
    Uri uri = FileProvider.getUriForFile(this, "com.g41us.strada.files", file);
    startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK));
  }
}
