package com.ccnacompanion.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.WebView;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

// Account tokens stay in native code; study data is cached under a different key per account.
// Mirrors the web bridge (dist/cloud-bridge.js) so both platforms behave the same way.
final class CloudAccount {
    private static final String KEY_ALIAS = "ccna_account_refresh_v1";
    private static final String DEFAULT_SITE = "https://ccna-companion-standalone.vercel.app/";
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");
    private final Activity activity;
    private final WebView webView;
    private final SharedPreferences study;
    private final SharedPreferences account;
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor();
    private final String baseUrl;
    private final String publishableKey;
    private final String siteUrl;
    private final boolean enabled;
    private volatile String accessToken = "";
    private volatile long accessUntil = 0;
    private volatile boolean syncing = false;
    private volatile String syncError = "";
    private volatile String notice = "";
    private volatile boolean patchSupported = true;
    private ScheduledFuture<?> pendingUpload;

    /** HTTP or network failure with a normalised Supabase error code. */
    static final class ApiException extends Exception {
        final int status;
        final String code;
        ApiException(int status, String code, String message) { super(message); this.status = status; this.code = code; }
    }

    CloudAccount(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
        study = activity.getSharedPreferences("study", Context.MODE_PRIVATE);
        account = activity.getSharedPreferences("cloud_account", Context.MODE_PRIVATE);
        String url = "", key = "", site = DEFAULT_SITE;
        try (InputStream stream = activity.getAssets().open("cloud.json")) {
            JSONObject config = new JSONObject(readAll(stream));
            url = config.optString("supabaseUrl", "").trim().replaceAll("/+$", "");
            key = config.optString("publishableKey", "").trim();
            site = config.optString("siteUrl", DEFAULT_SITE).trim();
        } catch (Exception ignored) {}
        baseUrl = url;
        publishableKey = key;
        siteUrl = site.startsWith("https://") ? site : DEFAULT_SITE;
        enabled = url.matches("https://[a-zA-Z0-9-]+\\.supabase\\.co") && !key.isEmpty() && !key.startsWith("sb_secret_");
        account.edit().putBoolean("cloud_enabled", enabled).apply();
        if (enabled && !userId().isEmpty()) worker.execute(this::syncQuietly);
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
    private boolean dirty(String id) { return account.getBoolean("dirty:" + id, false); }

    JSONObject status() {
        JSONObject result = new JSONObject();
        try {
            String id = userId();
            result.put("enabled", enabled);
            result.put("signedIn", enabled && !id.isEmpty());
            result.put("email", enabled ? account.getString("email", "") : "");
            result.put("lastEmail", account.getString("last_email", ""));
            result.put("syncPending", enabled && !id.isEmpty() && dirty(id));
            result.put("syncing", syncing);
            result.put("syncError", syncError);
            result.put("lastSyncedAt", id.isEmpty() ? 0 : account.getLong("synced_at:" + id, 0));
            result.put("online", isOnline());
            result.put("recovery", false);
            result.put("platform", "android");
        } catch (Exception ignored) {}
        return result;
    }

    synchronized String takeNotice() { String value = notice; notice = ""; return value; }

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

    /** Pull remote changes when the app returns to the foreground. */
    void syncInBackground() {
        if (enabled && !userId().isEmpty()) worker.execute(this::syncQuietly);
    }

    // Legacy entry point kept for older web assets.
    void auth(String action, String email, String password, int requestId) {
        JSONObject payload = new JSONObject();
        try { payload.put("email", email == null ? "" : email).put("password", password == null ? "" : password); } catch (Exception ignored) {}
        action(action, payload.toString(), requestId);
    }

    void action(String action, String payloadJson, int requestId) {
        worker.execute(() -> {
            JSONObject reply;
            try {
                if (!enabled) throw new ApiException(0, "not_configured", "Cloud sync is not configured yet.");
                JSONObject payload = payloadJson == null || payloadJson.isEmpty() ? new JSONObject() : new JSONObject(payloadJson);
                reply = perform(action == null ? "" : action, payload);
            } catch (ApiException error) {
                reply = errorReply(error.code, error.getMessage());
            } catch (Exception error) {
                reply = errorReply("unknown", "Account request failed. Please try again.");
            }
            callback(requestId, reply);
            notifyStatus();
        });
    }

    private JSONObject perform(String action, JSONObject payload) throws Exception {
        String email = payload.optString("email", "").trim().toLowerCase(Locale.ROOT);
        String password = payload.optString("password", "");
        String redirect = "?redirect_to=" + URLEncoder.encode(siteUrl, "UTF-8");
        boolean needsEmail = "signin".equals(action) || "signup".equals(action) || "recover".equals(action) || "resend".equals(action);
        if (needsEmail && !EMAIL.matcher(email).matches()) throw new ApiException(0, "email_address_invalid", "Enter a valid email address.");
        JSONObject reply = new JSONObject();
        switch (action) {
            case "signin": {
                if (password.isEmpty()) throw new ApiException(0, "missing_password", "Enter your password.");
                JSONObject body = new JSONObject().put("email", email).put("password", password);
                activate(request("POST", "/auth/v1/token?grant_type=password", body, "", "").json(), email);
                return afterSignIn();
            }
            case "signup": {
                if (password.length() < 8) throw new ApiException(0, "weak_password", "Use at least 8 characters.");
                JSONObject body = new JSONObject().put("email", email).put("password", password);
                JSONObject data = request("POST", "/auth/v1/signup" + redirect, body, "", "").json();
                account.edit().putString("last_email", email).apply();
                if (!data.optString("access_token").isEmpty()) { activate(data, email); return afterSignIn(); }
                JSONObject user = data.optJSONObject("user") != null ? data.optJSONObject("user") : data;
                JSONArray identities = user.optJSONArray("identities");
                if (identities != null && identities.length() == 0) throw new ApiException(0, "user_already_exists", "An account with this email already exists.");
                return reply.put("pendingConfirmation", true).put("email", email);
            }
            case "recover":
                request("POST", "/auth/v1/recover" + redirect, new JSONObject().put("email", email), "", "");
                account.edit().putString("last_email", email).apply();
                return reply.put("sent", true).put("email", email);
            case "resend":
                request("POST", "/auth/v1/resend" + redirect, new JSONObject().put("type", "signup").put("email", email), "", "");
                return reply.put("sent", true).put("email", email);
            case "update-password":
                if (password.length() < 8) throw new ApiException(0, "weak_password", "Use at least 8 characters.");
                authed("PUT", "/auth/v1/user", new JSONObject().put("password", password), "");
                return reply.put("passwordUpdated", true);
            case "sync":
                if (userId().isEmpty()) throw new ApiException(0, "signed_out", "Sign in to sync.");
                loadAccount();
                return reply.put("synced", true);
            default:
                throw new ApiException(0, "unknown_action", "Unknown account action.");
        }
    }

    private JSONObject afterSignIn() throws Exception {
        JSONObject reply = new JSONObject().put("signedIn", true).put("email", account.getString("email", ""));
        try { loadAccount(); }
        catch (Exception syncError) {
            String id = userId();
            if (id.isEmpty()) throw syncError instanceof ApiException ? syncError : new ApiException(0, "session_expired", "Sign in again to sync.");
            if (!study.contains("state:" + id)) {
                String initial = account.getBoolean("guest_claimed", false) ? "{}" : study.getString("state", "{}");
                study.edit().putString("state:" + id, initial).commit();
            }
            account.edit().putBoolean("guest_claimed", true).putBoolean("dirty:" + id, true).apply();
            reply.put("syncPending", true).put("code", "sync_delayed");
            queueUpload();
        }
        activity.runOnUiThread(() -> ReminderReceiver.scheduleFromState(activity));
        return reply;
    }

    void signOut(int requestId) {
        worker.execute(() -> {
            if (dirty(userId())) uploadQuietly();
            String token = accessToken;
            String email = account.getString("email", "");
            account.edit().remove("user_id").remove("email").remove("refresh_secret").putString("last_email", email).apply();
            accessToken = "";
            accessUntil = 0;
            syncError = "";
            ReminderReceiver.cancelAll(activity);
            JSONObject reply = new JSONObject();
            try { reply.put("signedOut", true); } catch (Exception ignored) {}
            callback(requestId, reply);
            notifyStatus();
            if (!token.isEmpty()) new Thread(() -> {
                try { request("POST", "/auth/v1/logout", new JSONObject(), token, ""); }
                catch (Exception ignored) {}
            }, "ccna-cloud-logout").start();
        });
    }

    private void activate(JSONObject session, String fallbackEmail) throws Exception {
        JSONObject user = session.optJSONObject("user");
        if (user == null || user.optString("id").isEmpty()) throw new ApiException(0, "incomplete_session", "Sign-in did not return an account ID.");
        String refresh = session.optString("refresh_token", "");
        if (refresh.isEmpty()) throw new ApiException(0, "incomplete_session", "Sign-in did not return a refresh token.");
        accessToken = session.getString("access_token");
        accessUntil = System.currentTimeMillis() + Math.max(60, session.optLong("expires_in", 3600) - 60) * 1000;
        String email = user.optString("email", fallbackEmail);
        account.edit().putString("user_id", user.getString("id"))
                .putString("email", email)
                .putString("last_email", email)
                .putString("refresh_secret", encrypt(refresh)).apply();
        syncError = "";
    }

    // The server ended the session (revoked, expired, password changed elsewhere, or the device key was lost).
    // Keep the cached progress for this account but require a fresh sign-in.
    private synchronized void expireSession() {
        String email = account.getString("email", "");
        account.edit().remove("user_id").remove("email").remove("refresh_secret").putString("last_email", email).apply();
        accessToken = "";
        accessUntil = 0;
        syncError = "";
        if (pendingUpload != null) pendingUpload.cancel(false);
        try { notice = new JSONObject().put("type", "expired").put("email", email).toString(); } catch (Exception ignored) {}
        activity.runOnUiThread(() -> ReminderReceiver.cancelAll(activity));
        notifyStatus();
    }

    private void syncQuietly() {
        try { if (dirty(userId())) upload(); else loadAccount(); }
        catch (Exception ignored) { /* Keep the account's local cache for offline study. */ }
    }

    private void uploadQuietly() { try { upload(); } catch (Exception ignored) {} }

    private void loadAccount() throws Exception {
        String id = userId();
        if (id.isEmpty()) return;
        setSyncing(true);
        String before = study.getString("state:" + id, null);
        try {
            Remote remote = fetchRemote();
            if (!id.equals(userId())) return;
            boolean isDirty = dirty(id);
            String localRaw = study.getString("state:" + id, null);
            if (remote != null && isDirty && localRaw != null) {
                String known = account.getString("remote_at:" + id, "");
                boolean remoteChanged = !remote.updatedAt.isEmpty() && !known.isEmpty() && !remote.updatedAt.equals(known);
                if (remoteChanged) study.edit().putString("state:" + id, mergeProgress(new JSONObject(localRaw), remote.state).toString()).commit();
                if (remoteChanged || known.isEmpty()) account.edit().putString("remote_at:" + id, remote.updatedAt).apply();
            } else if (remote != null) {
                study.edit().putString("state:" + id, remote.state.toString()).commit();
                account.edit().putLong("synced_at:" + id, System.currentTimeMillis()).putString("remote_at:" + id, remote.updatedAt).apply();
            } else {
                String initial = localRaw != null ? localRaw : "{}";
                if (!account.getBoolean("guest_claimed", false) && localRaw == null) initial = study.getString("state", "{}");
                study.edit().putString("state:" + id, initial).commit();
                account.edit().putBoolean("dirty:" + id, true).apply();
            }
            account.edit().putBoolean("guest_claimed", true).apply();
            syncError = "";
            if (dirty(id)) upload();
            String after = study.getString("state:" + id, null);
            if (after != null && !after.equals(before)) {
                activity.runOnUiThread(() -> {
                    webView.evaluateJavascript("window.accountRemoteUpdated && window.accountRemoteUpdated()", null);
                    ReminderReceiver.scheduleFromState(activity);
                });
            }
        } catch (ApiException error) {
            syncError = error.code;
            throw error;
        } finally { setSyncing(false); }
    }

    private void upload() throws Exception { upload(0); }

    // Uploads only succeed against the version this device last saw (optimistic concurrency);
    // if another device saved in between, merge its progress first and try again.
    private void upload(int attempt) throws Exception {
        String id = userId();
        if (id.isEmpty() || !dirty(id)) return;
        String snapshot = study.getString("state:" + id, "{}");
        String known = account.getString("remote_at:" + id, "");
        setSyncing(true);
        try {
            Response response;
            if (!known.isEmpty() && patchSupported) {
                JSONObject body = new JSONObject().put("state", new JSONObject(snapshot));
                try {
                    response = authed("PATCH", "/rest/v1/user_progress?user_id=eq." + URLEncoder.encode(id, "UTF-8")
                        + "&updated_at=eq." + URLEncoder.encode(known, "UTF-8") + "&select=updated_at", body, "return=representation");
                } catch (ApiException error) {
                    if (!"method_unsupported".equals(error.code)) throw error;
                    patchSupported = false;
                    upload(attempt);
                    return;
                }
                if (firstUpdatedAt(response).isEmpty()) {
                    if (attempt >= 3) throw new ApiException(0, "sync_conflict", "Progress changed on another device. Try again.");
                    Remote remote = fetchRemote();
                    if (!id.equals(userId())) return;
                    if (remote != null) {
                        JSONObject current = new JSONObject(study.getString("state:" + id, "{}"));
                        study.edit().putString("state:" + id, mergeProgress(current, remote.state).toString()).commit();
                        account.edit().putString("remote_at:" + id, remote.updatedAt).apply();
                        activity.runOnUiThread(() -> webView.evaluateJavascript("window.accountRemoteUpdated && window.accountRemoteUpdated()", null));
                    } else account.edit().remove("remote_at:" + id).apply();
                    upload(attempt + 1);
                    return;
                }
            } else {
                JSONObject body = new JSONObject().put("user_id", id).put("state", new JSONObject(snapshot));
                response = authed("POST", "/rest/v1/user_progress?on_conflict=user_id&select=updated_at", body, "resolution=merge-duplicates,return=representation");
            }
            String updatedAt = firstUpdatedAt(response);
            SharedPreferences.Editor edit = account.edit().putLong("synced_at:" + id, System.currentTimeMillis());
            if (!updatedAt.isEmpty()) edit.putString("remote_at:" + id, updatedAt); else edit.remove("remote_at:" + id);
            edit.apply();
            syncError = "";
            if (id.equals(userId()) && snapshot.equals(study.getString("state:" + id, "{}"))) account.edit().putBoolean("dirty:" + id, false).apply();
            else queueUpload();
        } catch (ApiException error) {
            syncError = error.code;
            throw error;
        } finally { setSyncing(false); }
    }

    private static String firstUpdatedAt(Response response) {
        try { JSONArray rows = new JSONArray(response.body); return rows.length() > 0 ? rows.getJSONObject(0).optString("updated_at", "") : ""; }
        catch (Exception ignored) { return ""; }
    }

    private static final class Remote {
        final JSONObject state; final String updatedAt;
        Remote(JSONObject state, String updatedAt) { this.state = state; this.updatedAt = updatedAt; }
    }

    private Remote fetchRemote() throws Exception {
        String id = userId();
        if (id.isEmpty()) return null;
        Response response = authed("GET", "/rest/v1/user_progress?user_id=eq." + URLEncoder.encode(id, "UTF-8") + "&select=state,updated_at", null, "");
        JSONArray rows = new JSONArray(response.body);
        if (rows.length() == 0) return null;
        JSONObject row = rows.getJSONObject(0);
        JSONObject state = row.optJSONObject("state");
        if (state == null) state = new JSONObject();
        JSONObject timer = state.optJSONObject("timer");
        if (timer != null && timer.optLong("startedAt", 0) > 0) timer.put("startedAt", 0);
        return new Remote(state, row.optString("updated_at", ""));
    }

    // Authorised REST call; retries once with a refreshed token when the access token is rejected early.
    private Response authed(String method, String path, JSONObject body, String prefer) throws Exception {
        try { return request(method, path, body, ensureToken(false), prefer); }
        catch (ApiException error) {
            if (error.status != 401) throw error;
            return request(method, path, body, ensureToken(true), prefer);
        }
    }

    private synchronized String ensureToken(boolean force) throws Exception {
        if (!force && !accessToken.isEmpty() && System.currentTimeMillis() < accessUntil) return accessToken;
        String encrypted = account.getString("refresh_secret", "");
        if (encrypted.isEmpty()) { if (!userId().isEmpty()) expireSession(); throw new ApiException(0, "session_expired", "Sign in again to sync."); }
        String refreshToken;
        try { refreshToken = decrypt(encrypted); }
        catch (Exception keyLost) { expireSession(); throw new ApiException(0, "session_expired", "Sign in again to sync."); }
        JSONObject refreshed;
        try {
            refreshed = request("POST", "/auth/v1/token?grant_type=refresh_token", new JSONObject().put("refresh_token", refreshToken), "", "").json();
        } catch (ApiException error) {
            if (error.status >= 400 && error.status < 500 && error.status != 408 && error.status != 429) expireSession();
            throw error;
        }
        String refresh = refreshed.optString("refresh_token", "");
        accessToken = refreshed.getString("access_token");
        accessUntil = System.currentTimeMillis() + Math.max(60, refreshed.optLong("expires_in", 3600) - 60) * 1000;
        if (!refresh.isEmpty()) account.edit().putString("refresh_secret", encrypt(refresh)).apply();
        return accessToken;
    }

    private Response request(String method, String path, JSONObject body, String bearer, String prefer) throws Exception {
        if (!enabled) throw new ApiException(0, "not_configured", "Cloud sync is not configured yet.");
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(baseUrl + path).openConnection();
            try { connection.setRequestMethod(method); }
            catch (java.net.ProtocolException unsupported) { throw new ApiException(0, "method_unsupported", "HTTP " + method + " is not supported."); }
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(15000);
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
            if (status >= 400) {
                JSONObject error = null;
                try { error = new JSONObject(raw); } catch (Exception ignored) {}
                String message = error == null ? "Request failed (" + status + ")."
                        : error.optString("msg", error.optString("message", error.optString("error_description", "Request failed (" + status + ").")));
                throw new ApiException(status, errorCode(error, message, status), message);
            }
            return new Response(raw);
        } catch (IOException network) {
            throw new ApiException(0, "network", "No internet connection.");
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    static String errorCode(JSONObject data, String message, int status) {
        String named = "";
        if (data != null) {
            named = data.optString("error_code", "");
            if (named.isEmpty()) { Object code = data.opt("code"); if (code instanceof String) named = (String) code; }
            if (named.isEmpty()) named = data.optString("error", "");
        }
        if (!named.isEmpty() && !"invalid_grant".equals(named)) return named;
        String text = message == null ? "" : message.toLowerCase(Locale.ROOT);
        if (text.contains("invalid login credentials")) return "invalid_credentials";
        if (text.contains("email not confirmed")) return "email_not_confirmed";
        if (text.contains("already registered") || text.contains("already been registered")) return "user_already_exists";
        if (text.contains("refresh token")) return "refresh_token_not_found";
        if (text.contains("rate limit") || status == 429) return "over_request_rate_limit";
        if (text.contains("password") && (text.contains("at least") || text.contains("weak"))) return "weak_password";
        if (text.contains("different from the old")) return "same_password";
        if (text.contains("jwt") || status == 401) return "jwt_invalid";
        return named.isEmpty() ? "http_" + status : named;
    }

    // Two devices changed the same account since their last sync: combine progress instead of dropping one side.
    static JSONObject mergeProgress(JSONObject local, JSONObject remote) throws JSONException {
        JSONObject out = new JSONObject(remote.toString());
        for (Iterator<String> it = local.keys(); it.hasNext(); ) { String k = it.next(); out.put(k, local.get(k)); }
        Set<String> done = new LinkedHashSet<>();
        addAll(done, local.optJSONArray("done"));
        addAll(done, remote.optJSONArray("done"));
        out.put("done", new JSONArray(new ArrayList<>(done)));
        for (String k : new String[]{"completedOn", "studyActivityByDay", "labProgress"}) out.put(k, keepMap(local.optJSONObject(k), remote.optJSONObject(k)));
        for (String k : new String[]{"studySecondsByTopic", "studySecondsByDay", "topicOvertimeSeconds", "mockUsage"}) out.put(k, maxMap(local.optJSONObject(k), remote.optJSONObject(k)));
        JSONObject stats = remote.optJSONObject("questionStats") == null ? new JSONObject() : new JSONObject(remote.optJSONObject("questionStats").toString());
        JSONObject localStats = local.optJSONObject("questionStats");
        if (localStats != null) for (Iterator<String> it = localStats.keys(); it.hasNext(); ) {
            String k = it.next();
            JSONObject mine = localStats.optJSONObject(k), theirs = stats.optJSONObject(k);
            if (theirs == null || mine == null || mine.optInt("attempts", 0) >= theirs.optInt("attempts", 0)) stats.put(k, localStats.get(k));
        }
        out.put("questionStats", stats);
        JSONArray history = new JSONArray();
        Set<String> seen = new LinkedHashSet<>();
        for (JSONArray list : new JSONArray[]{local.optJSONArray("mockHistory"), remote.optJSONArray("mockHistory")}) {
            if (list == null) continue;
            for (int i = 0; i < list.length() && history.length() < 5; i++) {
                JSONObject r = list.optJSONObject(i);
                if (r == null) continue;
                String key = r.optString("date") + "|" + r.optInt("right") + "|" + r.optInt("answered") + "|" + r.optInt("total");
                if (seen.add(key)) history.put(r);
            }
        }
        out.put("mockHistory", history);
        JSONArray remoteDone = remote.optJSONArray("done"), localDone = local.optJSONArray("done");
        if ((remoteDone == null ? 0 : remoteDone.length()) > (localDone == null ? 0 : localDone.length())) {
            if (remote.has("cursor")) out.put("cursor", remote.get("cursor"));
            if (remote.has("currentTopicId")) out.put("currentTopicId", remote.get("currentTopicId"));
        }
        return out;
    }
    private static void addAll(Set<String> target, JSONArray values) {
        if (values == null) return;
        for (int i = 0; i < values.length(); i++) target.add(values.optString(i));
    }
    private static JSONObject keepMap(JSONObject local, JSONObject remote) throws JSONException {
        JSONObject out = remote == null ? new JSONObject() : new JSONObject(remote.toString());
        if (local != null) for (Iterator<String> it = local.keys(); it.hasNext(); ) { String k = it.next(); out.put(k, local.get(k)); }
        return out;
    }
    private static JSONObject maxMap(JSONObject local, JSONObject remote) throws JSONException {
        JSONObject out = remote == null ? new JSONObject() : new JSONObject(remote.toString());
        if (local != null) for (Iterator<String> it = local.keys(); it.hasNext(); ) {
            String k = it.next();
            double value = Math.max(local.optDouble(k, 0), out.optDouble(k, 0));
            if (value == Math.rint(value) && Math.abs(value) < 9e15) out.put(k, (long) value); else out.put(k, value);
        }
        return out;
    }

    private boolean isOnline() {
        try {
            ConnectivityManager manager = (ConnectivityManager) activity.getSystemService(Context.CONNECTIVITY_SERVICE);
            NetworkCapabilities caps = manager.getNetworkCapabilities(manager.getActiveNetwork());
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception ignored) { return true; }
    }

    private void setSyncing(boolean value) { syncing = value; notifyStatus(); }

    private void notifyStatus() {
        activity.runOnUiThread(() -> webView.evaluateJavascript("window.accountStatusChanged && window.accountStatusChanged()", null));
    }

    private static JSONObject errorReply(String code, String message) {
        JSONObject reply = new JSONObject();
        try { reply.put("error", message == null || message.length() > 180 ? "Account request failed. Please try again." : message).put("code", code == null ? "unknown" : code); }
        catch (Exception ignored) {}
        return reply;
    }

    private static String readAll(InputStream stream) throws IOException {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            StringBuilder result = new StringBuilder(); String line;
            while ((line = reader.readLine()) != null) result.append(line);
            return result.toString();
        }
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
        JSONObject json() throws Exception { return body.isEmpty() ? new JSONObject() : new JSONObject(body); }
    }
}
