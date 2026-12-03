package com.ccnacompanion.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.WebView;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONArray;
import org.json.JSONObject;

// Account tokens stay in native code; study data is cached under a different key per account.
final class CloudAccount {
    private static final String KEY_ALIAS = "ccna_account_refresh_v1";
    private final Activity activity;
    private final WebView webView;
    private final SharedPreferences study;
    private final SharedPreferences account;
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor();
    private final String baseUrl;
    private final String publishableKey;
    private final boolean enabled;
    private volatile String accessToken = "";
    private volatile long accessUntil = 0;
    private ScheduledFuture<?> pendingUpload;

    CloudAccount(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
        study = activity.getSharedPreferences("study", Context.MODE_PRIVATE);
        account = activity.getSharedPreferences("cloud_account", Context.MODE_PRIVATE);
        String url = "", key = "";
        try (InputStream stream = activity.getAssets().open("cloud.json")) {
            JSONObject config = new JSONObject(readAll(stream));
            url = config.optString("supabaseUrl", "").trim().replaceAll("/+$", "");
            key = config.optString("publishableKey", "").trim();
        } catch (Exception ignored) {}
        baseUrl = url;
        publishableKey = key;
        enabled = url.matches("https://[a-zA-Z0-9-]+\\.supabase\\.co") && !key.isEmpty();
        account.edit().putBoolean("cloud_enabled", enabled).apply();
        if (enabled && !userId().isEmpty()) worker.execute(this::syncOnLaunch);
    }

    static String savedState(Context context) {
        SharedPreferences auth = context.getSharedPreferences("cloud_account", Context.MODE_PRIVATE);
        if (auth.getBoolean("cloud_enabled", false)) {
            String id = auth.getString("user_id", "");
            return id.isEmpty() ? "{}" : context.getSharedPreferences("study", Context.MODE_PRIVATE).getString("state:" + id, "{}");
        }
        return context.getSharedPreferences("study", Context.MODE_PRIVATE).getString("state", "{}");
    }

    boolean isEnabled() { return enabled; }
    String userId() { return enabled ? account.getString("user_id", "") : ""; }
    String stateKey() { String id = userId(); return id.isEmpty() ? "state" : "state:" + id; }
    String loadState() { return enabled && userId().isEmpty() ? "{}" : study.getString(stateKey(), "{}"); }

    JSONObject status() {
        JSONObject result = new JSONObject();
        try {
            result.put("enabled", enabled);
            result.put("signedIn", enabled && !userId().isEmpty());
            result.put("email", enabled ? account.getString("email", "") : "");
            result.put("syncPending", enabled && account.getBoolean("dirty:" + userId(), false));
        } catch (Exception ignored) {}
        return result;
    }

    void saveState(String json) {
        if (enabled && userId().isEmpty()) return;
        String id = userId();
        study.edit().putString(stateKey(), json).apply();
        if (!id.isEmpty()) {
            account.edit().putBoolean("dirty:" + id, true).apply();
            queueUpload();
        }
    }

    synchronized void queueUpload() {
        if (!enabled || userId().isEmpty()) return;
        if (pendingUpload != null) pendingUpload.cancel(false);
        pendingUpload = worker.schedule(this::uploadQuietly, 1500, TimeUnit.MILLISECONDS);
    }

    void auth(String action, String email, String password, int requestId) {
        worker.execute(() -> {
            JSONObject reply = new JSONObject();
            try {
                if (!enabled) throw new Exception("Cloud sync is not configured yet.");
                if (!"signin".equals(action) && !"signup".equals(action)) throw new Exception("Unknown account action.");
                String cleanEmail = email == null ? "" : email.trim().toLowerCase(java.util.Locale.ROOT);
                if (!cleanEmail.contains("@") || password == null || password.length() < 6) throw new Exception("Enter a valid email and a password of at least 6 characters.");
                JSONObject body = new JSONObject().put("email", cleanEmail).put("password", password);
                String path = "signup".equals(action) ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
                JSONObject session = request("POST", path, body, "", "").json();
                if (session.optString("access_token").isEmpty()) {
                    reply.put("pendingConfirmation", true);
                } else {
                    activate(session, cleanEmail);
                    try { firstLoad(); }
                    catch (Exception syncError) {
                        String id = userId();
                        if (!study.contains("state:" + id)) {
                            String initial = account.getBoolean("guest_claimed", false) ? "{}" : study.getString("state", "{}");
                            study.edit().putString("state:" + id, initial).commit();
                        }
                        account.edit().putBoolean("guest_claimed", true).putBoolean("dirty:" + id, true).apply();
                        reply.put("syncPending", true);
                        queueUpload();
                    }
                    reply.put("signedIn", true).put("email", account.getString("email", cleanEmail));
                }
            } catch (Exception error) {
                try { reply.put("error", safeMessage(error)); } catch (Exception ignored) {}
            }
            callback(requestId, reply);
        });
    }

    void signOut(int requestId) {
        worker.execute(() -> {
            if (account.getBoolean("dirty:" + userId(), false)) uploadQuietly();
            String token = accessToken;
            account.edit().remove("user_id").remove("email").remove("refresh_secret").apply();
            accessToken = "";
            accessUntil = 0;
            ReminderReceiver.cancelAll(activity);
            JSONObject reply = new JSONObject();
            try { reply.put("signedOut", true); } catch (Exception ignored) {}
            callback(requestId, reply);
            if (!token.isEmpty()) new Thread(() -> {
                try { request("POST", "/auth/v1/logout", new JSONObject(), token, ""); }
                catch (Exception ignored) {}
            }, "ccna-cloud-logout").start();
        });
    }

    private void activate(JSONObject session, String fallbackEmail) throws Exception {
        JSONObject user = session.optJSONObject("user");
        if (user == null || user.optString("id").isEmpty()) throw new Exception("Sign-in did not return an account ID.");
        String refresh = session.optString("refresh_token", "");
        if (refresh.isEmpty()) throw new Exception("Sign-in did not return a refresh token.");
        accessToken = session.getString("access_token");
        accessUntil = System.currentTimeMillis() + Math.max(60, session.optLong("expires_in", 3600) - 60) * 1000;
        account.edit().putString("user_id", user.getString("id"))
                .putString("email", user.optString("email", fallbackEmail))
                .putString("refresh_secret", encrypt(refresh)).apply();
    }

    private void firstLoad() throws Exception {
        String id = userId();
        if (id.isEmpty()) return;
        boolean dirty = account.getBoolean("dirty:" + id, false);
        if (dirty && study.contains("state:" + id)) { upload(); account.edit().putBoolean("guest_claimed", true).apply(); return; }
        JSONObject remote = fetchRemote();
        if (remote != null) {
            study.edit().putString("state:" + id, remote.toString()).commit();
        } else {
            String initial = study.getString("state:" + id, "{}");
            if (!account.getBoolean("guest_claimed", false) && !study.contains("state:" + id)) {
                initial = study.getString("state", "{}");
            }
            study.edit().putString("state:" + id, initial).commit();
            account.edit().putBoolean("guest_claimed", true).putBoolean("dirty:" + id, true).apply();
            upload();
        }
        account.edit().putBoolean("guest_claimed", true).apply();
        activity.runOnUiThread(() -> ReminderReceiver.scheduleFromState(activity));
    }

    private void syncOnLaunch() {
        try {
            ensureToken();
            if (account.getBoolean("dirty:" + userId(), false)) upload();
            else {
                JSONObject remote = fetchRemote();
                if (remote != null && !remote.toString().equals(loadState())) {
                    if (account.getBoolean("dirty:" + userId(), false)) upload();
                    else {
                        study.edit().putString(stateKey(), remote.toString()).commit();
                        activity.runOnUiThread(() -> webView.evaluateJavascript("window.accountRemoteUpdated && window.accountRemoteUpdated()", null));
                    }
                }
            }
        } catch (Exception ignored) { /* Keep the account's local cache for offline study. */ }
    }

    private void uploadQuietly() { try { upload(); } catch (Exception ignored) {} }

    private void upload() throws Exception {
        String id = userId();
        if (id.isEmpty()) return;
        String snapshot = study.getString("state:" + id, "{}");
        JSONObject body = new JSONObject().put("user_id", id).put("state", new JSONObject(snapshot));
        request("POST", "/rest/v1/user_progress?on_conflict=user_id", body, ensureToken(), "resolution=merge-duplicates,return=minimal");
        if (id.equals(userId()) && snapshot.equals(study.getString("state:" + id, "{}"))) account.edit().putBoolean("dirty:" + id, false).apply();
        else queueUpload();
    }

    private JSONObject fetchRemote() throws Exception {
        String id = userId();
        if (id.isEmpty()) return null;
        Response response = request("GET", "/rest/v1/user_progress?user_id=eq." + id + "&select=state", null, ensureToken(), "");
        JSONArray rows = new JSONArray(response.body);
        return rows.length() == 0 ? null : rows.getJSONObject(0).optJSONObject("state");
    }

    private String ensureToken() throws Exception {
        if (!accessToken.isEmpty() && System.currentTimeMillis() < accessUntil) return accessToken;
        String encrypted = account.getString("refresh_secret", "");
        if (encrypted.isEmpty()) throw new Exception("Sign in again to sync.");
        JSONObject refreshed = request("POST", "/auth/v1/token?grant_type=refresh_token",
                new JSONObject().put("refresh_token", decrypt(encrypted)), "", "").json();
        String refresh = refreshed.optString("refresh_token", "");
        accessToken = refreshed.getString("access_token");
        accessUntil = System.currentTimeMillis() + Math.max(60, refreshed.optLong("expires_in", 3600) - 60) * 1000;
        if (!refresh.isEmpty()) account.edit().putString("refresh_secret", encrypt(refresh)).apply();
        return accessToken;
    }

    private Response request(String method, String path, JSONObject body, String bearer, String prefer) throws Exception {
        if (!enabled) throw new Exception("Cloud sync is not configured yet.");
        HttpURLConnection connection = (HttpURLConnection) new URL(baseUrl + path).openConnection();
        connection.setRequestMethod(method);
        connection.setConnectTimeout(10000);
        connection.setReadTimeout(10000);
        connection.setRequestProperty("apikey", publishableKey);
        if (!bearer.isEmpty()) connection.setRequestProperty("Authorization", "Bearer " + bearer);
        connection.setRequestProperty("Accept", "application/json");
        if (!prefer.isEmpty()) connection.setRequestProperty("Prefer", prefer);
        if (body != null) {
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json");
            try (OutputStream output = connection.getOutputStream()) { output.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
        }
        int status = connection.getResponseCode();
        InputStream stream = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
        String raw = stream == null ? "" : readAll(stream);
        connection.disconnect();
        if (status >= 400) {
            String message = raw;
            try {
                JSONObject error = new JSONObject(raw);
                message = error.optString("msg", error.optString("message", error.optString("error_description", "Request failed.")));
            } catch (Exception ignored) {}
            throw new Exception(message);
        }
        return new Response(raw);
    }

    private static String readAll(InputStream stream) throws Exception {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            StringBuilder result = new StringBuilder(); String line;
            while ((line = reader.readLine()) != null) result.append(line);
            return result.toString();
        }
    }

    private static String safeMessage(Exception error) {
        String message = error.getMessage();
        return message == null || message.length() > 180 ? "Account request failed. Please try again." : message;
    }

    private void callback(int requestId, JSONObject reply) {
        String script = "window.accountReply && window.accountReply(" + requestId + "," + JSONObject.quote(reply.toString()) + ")";
        activity.runOnUiThread(() -> webView.evaluateJavascript(script, null));
    }

    private static SecretKey secretKey() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore"); store.load(null);
        KeyStore.Entry entry = store.getEntry(KEY_ALIAS, null);
        if (entry instanceof KeyStore.SecretKeyEntry) return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }

    private static String encrypt(String text) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding"); cipher.init(Cipher.ENCRYPT_MODE, secretKey());
        byte[] iv = cipher.getIV(), data = cipher.doFinal(text.getBytes(StandardCharsets.UTF_8));
        byte[] packed = new byte[iv.length + data.length];
        System.arraycopy(iv, 0, packed, 0, iv.length);
        System.arraycopy(data, 0, packed, iv.length, data.length);
        return Base64.encodeToString(packed, Base64.NO_WRAP);
    }

    private static String decrypt(String encoded) throws Exception {
        byte[] bytes = Base64.decode(encoded, Base64.NO_WRAP);
        if (bytes.length < 13) throw new Exception("Sign in again to sync.");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, secretKey(), new GCMParameterSpec(128, bytes, 0, 12));
        return new String(cipher.doFinal(bytes, 12, bytes.length - 12), StandardCharsets.UTF_8);
    }

    private static final class Response {
        final String body;
        Response(String body) { this.body = body; }
        JSONObject json() throws Exception { return new JSONObject(body); }
    }
}
