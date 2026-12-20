package com.ccnacompanion.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.net.Uri;
import android.view.View;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView webView;
    private CloudAccount cloud;
    private boolean inResource = false;
    private static final String HOME = "file:///android_asset/index.html";

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        ReminderReceiver.createChannel(this);
        webView = new WebView(this);
        webView.setBackgroundColor(0xfff5f7fb);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        cloud = new CloudAccount(this, webView);
        webView.addJavascriptInterface(new Bridge(), "StudyBridge");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOME.equals(uri.toString())) return false;
                if (isAllowedResource(uri)) return false;
                if ("https".equals(uri.getScheme())) startActivity(new Intent(Intent.ACTION_VIEW, uri));
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) { inResource = !url.startsWith(HOME); }
        });
        setContentView(webView);
        webView.loadUrl(HOME);
    }

    private boolean isAllowedResource(Uri uri) {
        String host = uri.getHost();
        return "https".equals(uri.getScheme()) && ("ccna-notes.netlify.app".equals(host)
                || "youtube.com".equals(host) || "www.youtube.com".equals(host)
                || "m.youtube.com".equals(host) || "youtu.be".equals(host));
    }

    private boolean isYouTube(Uri uri) {
        String host = uri.getHost();
        return "youtube.com".equals(host) || "www.youtube.com".equals(host) || "m.youtube.com".equals(host) || "youtu.be".equals(host);
    }

    // Set in Settings → "Where videos play". The YouTube app uses the student's own account, so Premium removes ads there.
    private boolean videosInYouTubeApp() {
        try { return new JSONObject(cloud.loadState()).optBoolean("videosInYouTubeApp", false); }
        catch (Exception ignored) { return false; }
    }

    private void openInYouTubeApp(Uri uri) {
        Intent app = new Intent(Intent.ACTION_VIEW, uri);
        app.setPackage("com.google.android.youtube");
        try { startActivity(app); }
        catch (ActivityNotFoundException notInstalled) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
            catch (ActivityNotFoundException ignored) {}
        }
    }

    @Override public void onBackPressed() {
        if (inResource) { webView.addJavascriptInterface(new Bridge(), "StudyBridge"); webView.loadUrl(HOME); return; }
        if (webView.canGoBack()) { webView.goBack(); return; }
        super.onBackPressed();
    }

    @Override protected void onPause() {
        pauseTimerInSavedState();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (webView != null && !inResource) webView.evaluateJavascript("window.studyTimerPausedFromNative && window.studyTimerPausedFromNative()", null);
        if (cloud != null) cloud.syncInBackground();
    }

    private void pauseTimerInSavedState() {
        try {
            String raw = cloud.loadState();
            JSONObject study = new JSONObject(raw);
            JSONObject timer = study.optJSONObject("timer");
            if (timer == null) return;
            long started = timer.optLong("startedAt", 0);
            if (started <= 0) return;
            long delta = Math.max(0, (System.currentTimeMillis() - started) / 1000);
            int before = timer.optInt("elapsedSec", 0);
            int goal = timer.optInt("goalSec", 0);
            String topic = timer.optString("topicId", "");
            timer.put("elapsedSec", before + delta);
            timer.put("startedAt", 0);
            if (!topic.isEmpty() && delta > 0) {
                JSONObject seconds = study.optJSONObject("studySecondsByTopic");
                if (seconds == null) seconds = new JSONObject();
                seconds.put(topic, seconds.optLong(topic, 0) + delta);
                study.put("studySecondsByTopic", seconds);
                JSONObject overtime = study.optJSONObject("topicOvertimeSeconds");
                if (overtime == null) overtime = new JSONObject();
                long extra = Math.max(0, before + delta - goal) - Math.max(0, before - goal);
                overtime.put(topic, overtime.optLong(topic, 0) + extra);
                study.put("topicOvertimeSeconds", overtime);
            }
            if (delta > 0) {
                JSONObject days = study.optJSONObject("studySecondsByDay");
                if (days == null) days = new JSONObject();
                java.text.SimpleDateFormat date = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US);
                String today = date.format(new java.util.Date());
                days.put(today, days.optLong(today, 0) + delta);
                study.put("studySecondsByDay", days);
            }
            getSharedPreferences("study", MODE_PRIVATE).edit().putString(cloud.stateKey(), study.toString()).commit();
            cloud.queueUpload();
        } catch (Exception ignored) {}
    }

    private class Bridge {
        @JavascriptInterface public String loadState() {
            return cloud.loadState();
        }
        @JavascriptInterface public void saveState(String json) {
            cloud.saveState(json);
        }
        @JavascriptInterface public String accountStatus() { return cloud.status().toString(); }
        @JavascriptInterface public void accountAuth(String action, String email, String password, int requestId) {
            cloud.auth(action, email, password, requestId);
        }
        @JavascriptInterface public void accountAction(String action, String payload, int requestId) {
            cloud.action(action, payload, requestId);
        }
        @JavascriptInterface public String accountNotice() { return cloud.takeNotice(); }
        @JavascriptInterface public void flush() { cloud.queueUpload(); }
        @JavascriptInterface public void accountSignOut(int requestId) { pauseTimerInSavedState(); cloud.signOut(requestId); }
        @JavascriptInterface public void configureReminders(boolean askPermission) {
            runOnUiThread(() -> {
                ReminderReceiver.scheduleFromState(MainActivity.this);
                boolean enabled = false;
                try {
                    JSONObject state = new JSONObject(loadState());
                    enabled = state.optBoolean("ready", false) && (state.optBoolean("studyReminderEnabled", true)
                            || state.optBoolean("reviewReminderEnabled", true) || state.optBoolean("missedReminderEnabled", false));
                } catch (Exception ignored) {}
                if (askPermission && enabled && Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7);
                }
            });
        }
        @JavascriptInterface public void clearReminder() {
            runOnUiThread(() -> ReminderReceiver.cancelAll(MainActivity.this));
        }
        @JavascriptInterface public void setTheme(String theme) {
            runOnUiThread(() -> {
                boolean dark = "dark".equals(theme);
                int bg = dark ? 0xff161923 : 0xfff1ece3; // ink or bone, matching the editorial theme
                webView.setBackgroundColor(bg);
                getWindow().setStatusBarColor(bg);
                getWindow().setNavigationBarColor(bg);
                int lightBars = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                int flags = webView.getSystemUiVisibility();
                flags = dark ? flags & ~lightBars : flags | lightBars;
                webView.setSystemUiVisibility(flags);
            });
        }
        @JavascriptInterface public void openResource(String rawUrl) {
            runOnUiThread(() -> {
                Uri uri = Uri.parse(rawUrl);
                String host = uri.getHost();
                if (!"https".equals(uri.getScheme()) || host == null) return;
                if (isYouTube(uri) && videosInYouTubeApp()) {
                    openInYouTubeApp(uri);
                } else if (isAllowedResource(uri)) {
                    // Third-party video and note pages must never receive the study-data bridge.
                    webView.removeJavascriptInterface("StudyBridge");
                    inResource = true;
                    webView.loadUrl(rawUrl);
                } else if (host.equals("learningcontent.cisco.com")) {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                }
            });
        }
    }
}
