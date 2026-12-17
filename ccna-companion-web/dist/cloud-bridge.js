// Web account bridge: Supabase email/password auth plus per-account progress sync.
// Exposes the same window.StudyBridge interface the Android app provides natively.
(() => {
  const config = window.CCNA_CLOUD_CONFIG || {};
  const baseUrl = String(config.supabaseUrl || '').trim().replace(/\/+$/, '');
  const key = String(config.publishableKey || '').trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(baseUrl) || !key || key.startsWith('sb_secret_')) return;

  const sessionKey = 'ccna-cloud-session-v1';
  const claimedKey = 'ccna-cloud-guest-claimed-v1';
  const lastEmailKey = 'ccna-cloud-last-email';
  const cacheKey = id => `ccna-state:${id}`;
  const dirtyKey = id => `ccna-cloud-dirty:${id}`;
  const syncKey = id => `ccna-cloud-sync:${id}`;
  let session = parse(localStorage.getItem(sessionKey));
  if (session && !session.user?.id) session = null;
  let uploadTimer = null;
  let refreshTask = null;
  let syncing = false;
  let syncError = '';
  let recovery = false;
  let notice = null;

  function parse(value) { try { return JSON.parse(value); } catch { return null; } }
  function id() { return session?.user?.id || ''; }
  function persistSession() { if (session) localStorage.setItem(sessionKey, JSON.stringify(session)); else localStorage.removeItem(sessionKey); }
  function syncInfo(accountId = id()) { return parse(localStorage.getItem(syncKey(accountId))) || {}; }
  function setSyncInfo(accountId, patch) { localStorage.setItem(syncKey(accountId), JSON.stringify({...syncInfo(accountId), ...patch})); }
  function redirectUrl() { return location.origin + location.pathname; }
  function emit() { try { window.accountStatusChanged?.(); } catch {} }

  function status() {
    const accountId = id();
    return {
      enabled: true,
      signedIn: Boolean(accountId),
      email: session?.user?.email || '',
      lastEmail: localStorage.getItem(lastEmailKey) || '',
      syncPending: Boolean(accountId && localStorage.getItem(dirtyKey(accountId))),
      syncing,
      syncError,
      lastSyncedAt: accountId ? Number(syncInfo(accountId).syncedAt || 0) : 0,
      online: navigator.onLine !== false,
      recovery: Boolean(accountId && recovery),
      platform: 'web'
    };
  }

  function cacheState(value) {
    const copy = value && typeof value === 'object' && !Array.isArray(value) ? {...value} : {};
    if (copy.timer?.startedAt) copy.timer = {...copy.timer, startedAt: 0};
    return copy;
  }

  // Supabase errors arrive in several shapes; normalise them to {code, message, status}.
  class CloudError extends Error {
    constructor(code, message, status = 0) { super(message || code); this.code = code; this.status = status; }
  }
  function errorCode(data, status) {
    const named = data?.error_code || (typeof data?.code === 'string' ? data.code : '') || data?.error || '';
    if (named && named !== 'invalid_grant') return named;
    const text = String(data?.msg || data?.message || data?.error_description || '').toLowerCase();
    if (text.includes('invalid login credentials')) return 'invalid_credentials';
    if (text.includes('email not confirmed')) return 'email_not_confirmed';
    if (text.includes('already registered') || text.includes('already been registered')) return 'user_already_exists';
    if (text.includes('refresh token')) return 'refresh_token_not_found';
    if (text.includes('rate limit') || status === 429) return 'over_request_rate_limit';
    if (text.includes('password') && (text.includes('at least') || text.includes('weak'))) return 'weak_password';
    if (text.includes('different from the old')) return 'same_password';
    if (text.includes('jwt') || status === 401) return 'jwt_invalid';
    return named || `http_${status}`;
  }
  async function request(method, path, body, bearer = '', prefer = '') {
    const headers = {'apikey': key, 'Accept': 'application/json'};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (bearer) headers.Authorization = `Bearer ${bearer}`;
    if (prefer) headers.Prefer = prefer;
    let response;
    try {
      response = await fetch(baseUrl + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
    } catch (error) {
      // fetch() also fails when the server can't be reached (DNS, blocked, outdated page), not only when offline.
      throw navigator.onLine === false ? new CloudError('network', 'No internet connection.') : new CloudError('server_unreachable', 'Could not reach the account server.');
    }
    const raw = await response.text();
    const data = parse(raw);
    if (!response.ok) throw new CloudError(errorCode(data, response.status), data?.msg || data?.message || data?.error_description || `Cloud request failed (${response.status})`, response.status);
    return data ?? raw;
  }

  function jwtClaims(token) {
    try {
      const part = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(decodeURIComponent(escape(atob(part + '='.repeat((4 - part.length % 4) % 4)))));
    } catch { return {}; }
  }
  function acceptSession(data, fallbackEmail = '') {
    const claims = data?.access_token ? jwtClaims(data.access_token) : {};
    const user = data?.user || (claims.sub ? {id: claims.sub, email: claims.email} : null);
    if (!data?.access_token || !data?.refresh_token || !user?.id) throw new CloudError('incomplete_session', 'Sign-in did not return a complete session.');
    const expiresIn = Number(data.expires_in || (claims.exp ? claims.exp - Date.now() / 1000 : 3600));
    session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + Math.max(60, expiresIn - 60) * 1000,
      user: {id: user.id, email: user.email || fallbackEmail || session?.user?.email || ''}
    };
    if (session.user.email) localStorage.setItem(lastEmailKey, session.user.email);
    persistSession();
  }

  // The session ended on the server (revoked, expired refresh token, password changed elsewhere).
  // Keep the account's cached progress on this device, but require a fresh sign-in.
  function expireSession() {
    const email = session?.user?.email || '';
    clearTimeout(uploadTimer);
    session = null;
    recovery = false;
    persistSession();
    if (email) localStorage.setItem(lastEmailKey, email);
    notice = {type: 'expired', email};
    try { window.accountSessionExpired?.(); } catch {}
    emit();
  }

  async function accessToken(force = false) {
    if (!id()) throw new CloudError('signed_out', 'Sign in to sync.');
    if (!force && session.access_token && Date.now() < session.expires_at) return session.access_token;
    if (!refreshTask) {
      const sent = session.refresh_token;
      refreshTask = request('POST', '/auth/v1/token?grant_type=refresh_token', {refresh_token: sent})
        .then(data => { acceptSession({...data, user: data.user || session.user}); return session.access_token; })
        .catch(error => {
          if (error.code !== 'network' && error.status >= 400 && error.status < 500 && ![408, 429].includes(error.status) && session?.refresh_token === sent) expireSession();
          throw error;
        })
        .finally(() => { refreshTask = null; });
    }
    return refreshTask;
  }
  // Authorised REST call; retries once with a refreshed token when the access token is rejected early.
  async function authed(method, path, body, prefer = '') {
    try { return await request(method, path, body, await accessToken(), prefer); }
    catch (error) {
      if (error.status !== 401) throw error;
      return request(method, path, body, await accessToken(true), prefer);
    }
  }

  async function fetchRemote(accountId) {
    const rows = await authed('GET', `/rest/v1/user_progress?user_id=eq.${encodeURIComponent(accountId)}&select=state,updated_at`);
    return Array.isArray(rows) && rows.length ? {state: cacheState(rows[0].state), updatedAt: rows[0].updated_at || ''} : null;
  }

  // Uploads only succeed against the version this device last saw (optimistic concurrency);
  // if another device saved in between, merge its progress first and try again.
  async function upload(attempt = 0) {
    const accountId = id();
    if (!accountId || !localStorage.getItem(dirtyKey(accountId))) return;
    const snapshot = localStorage.getItem(cacheKey(accountId)) || '{}';
    const known = syncInfo(accountId).remoteUpdatedAt || '';
    syncing = true; emit();
    try {
      let rows;
      if (known) {
        rows = await authed('PATCH', `/rest/v1/user_progress?user_id=eq.${encodeURIComponent(accountId)}&updated_at=eq.${encodeURIComponent(known)}&select=updated_at`,
          {state: parse(snapshot) || {}}, 'return=representation');
        if (!Array.isArray(rows) || !rows.length) {
          if (attempt >= 3) throw new CloudError('sync_conflict', 'Progress changed on another device. Try again.');
          const remote = await fetchRemote(accountId);
          if (id() !== accountId) return;
          if (remote) {
            const current = parse(localStorage.getItem(cacheKey(accountId))) || {};
            localStorage.setItem(cacheKey(accountId), JSON.stringify(mergeProgress(current, remote.state)));
            setSyncInfo(accountId, {remoteUpdatedAt: remote.updatedAt});
            try { window.accountRemoteUpdated?.(); } catch {}
          } else setSyncInfo(accountId, {remoteUpdatedAt: ''});
          return upload(attempt + 1);
        }
      } else {
        rows = await authed('POST', '/rest/v1/user_progress?on_conflict=user_id&select=updated_at',
          {user_id: accountId, state: parse(snapshot) || {}}, 'resolution=merge-duplicates,return=representation');
      }
      const updatedAt = Array.isArray(rows) && rows[0]?.updated_at ? rows[0].updated_at : '';
      setSyncInfo(accountId, {syncedAt: Date.now(), remoteUpdatedAt: updatedAt});
      syncError = '';
      if (id() === accountId && localStorage.getItem(cacheKey(accountId)) === snapshot) localStorage.removeItem(dirtyKey(accountId));
      else queueUpload();
    } catch (error) {
      syncError = error.code || 'sync_failed';
      throw error;
    } finally { syncing = false; emit(); }
  }
  function queueUpload(delay = 1500) {
    clearTimeout(uploadTimer);
    uploadTimer = setTimeout(() => { upload().catch(() => {}); }, delay);
  }

  // Two devices changed the same account since their last sync: combine progress instead of dropping one side.
  function mergeProgress(local, remote) {
    const out = {...remote, ...local};
    const union = (a, b) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
    const maxMap = (a = {}, b = {}) => { const m = {...b}; for (const [k, v] of Object.entries(a || {})) m[k] = Math.max(Number(v) || 0, Number(m[k]) || 0); return m; };
    const keepMap = (a = {}, b = {}) => ({...(b || {}), ...(a || {})});
    out.done = union(local.done, remote.done);
    out.completedOn = keepMap(local.completedOn, remote.completedOn);
    out.studySecondsByTopic = maxMap(local.studySecondsByTopic, remote.studySecondsByTopic);
    out.studySecondsByDay = maxMap(local.studySecondsByDay, remote.studySecondsByDay);
    out.topicOvertimeSeconds = maxMap(local.topicOvertimeSeconds, remote.topicOvertimeSeconds);
    out.mockUsage = maxMap(local.mockUsage, remote.mockUsage);
    out.studyActivityByDay = keepMap(local.studyActivityByDay, remote.studyActivityByDay);
    out.labProgress = keepMap(local.labProgress, remote.labProgress);
    const stats = {...(remote.questionStats || {})};
    for (const [qid, entry] of Object.entries(local.questionStats || {})) {
      const other = stats[qid];
      stats[qid] = !other || (Number(entry?.attempts) || 0) >= (Number(other.attempts) || 0) ? entry : other;
    }
    out.questionStats = stats;
    const seen = new Set();
    out.mockHistory = [...(local.mockHistory || []), ...(remote.mockHistory || [])]
      .filter(r => { const k = JSON.stringify([r?.date, r?.right, r?.answered, r?.total]); if (seen.has(k)) return false; seen.add(k); return true; })
      .slice(0, 5);
    if ((remote.done || []).length > (local.done || []).length) { out.cursor = remote.cursor; out.currentTopicId = remote.currentTopicId; }
    return out;
  }

  async function loadAccount() {
    const accountId = id();
    if (!accountId) return;
    syncing = true; emit();
    const before = localStorage.getItem(cacheKey(accountId));
    try {
      const remote = await fetchRemote(accountId);
      if (id() !== accountId) return;
      const info = syncInfo(accountId);
      const dirty = Boolean(localStorage.getItem(dirtyKey(accountId)));
      const local = parse(localStorage.getItem(cacheKey(accountId)));
      if (remote && dirty && local) {
        const remoteChanged = remote.updatedAt && info.remoteUpdatedAt && remote.updatedAt !== info.remoteUpdatedAt;
        if (remoteChanged) localStorage.setItem(cacheKey(accountId), JSON.stringify(mergeProgress(local, remote.state)));
        if (remoteChanged || !info.remoteUpdatedAt) setSyncInfo(accountId, {remoteUpdatedAt: remote.updatedAt});
      } else if (remote) {
        localStorage.setItem(cacheKey(accountId), JSON.stringify(remote.state));
        setSyncInfo(accountId, {syncedAt: Date.now(), remoteUpdatedAt: remote.updatedAt});
      } else {
        const guest = !localStorage.getItem(claimedKey) && !local ? localStorage.getItem('ccna-state') : null;
        localStorage.setItem(cacheKey(accountId), guest || localStorage.getItem(cacheKey(accountId)) || '{}');
        localStorage.setItem(dirtyKey(accountId), '1');
      }
      localStorage.setItem(claimedKey, '1');
      syncError = '';
      if (localStorage.getItem(dirtyKey(accountId))) await upload();
      if (localStorage.getItem(cacheKey(accountId)) !== before) window.accountRemoteUpdated?.();
    } catch (error) {
      syncError = error.code || 'sync_failed';
      throw error;
    } finally { syncing = false; emit(); }
  }

  function validEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value); }
  async function act(action, payload = {}) {
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const redirect = `?redirect_to=${encodeURIComponent(redirectUrl())}`;
    if (['signin', 'signup', 'recover', 'resend'].includes(action) && !validEmail(email)) throw new CloudError('email_address_invalid', 'Enter a valid email address.');
    if (action === 'signin') {
      if (!password) throw new CloudError('missing_password', 'Enter your password.');
      const data = await request('POST', '/auth/v1/token?grant_type=password', {email, password});
      acceptSession(data, email);
      return afterSignIn();
    }
    if (action === 'signup') {
      if (password.length < 8) throw new CloudError('weak_password', 'Use at least 8 characters.');
      const data = await request('POST', `/auth/v1/signup${redirect}`, {email, password});
      localStorage.setItem(lastEmailKey, email);
      if (data?.access_token) { acceptSession(data, email); return afterSignIn(); }
      // With email confirmation on, Supabase hides existing accounts by returning a user without identities.
      const user = data?.user || data;
      if (Array.isArray(user?.identities) && user.identities.length === 0) throw new CloudError('user_already_exists', 'An account with this email already exists.');
      return {pendingConfirmation: true, email};
    }
    if (action === 'recover') {
      await request('POST', `/auth/v1/recover${redirect}`, {email});
      localStorage.setItem(lastEmailKey, email);
      return {sent: true, email};
    }
    if (action === 'resend') {
      await request('POST', `/auth/v1/resend${redirect}`, {type: 'signup', email});
      return {sent: true, email};
    }
    if (action === 'update-password') {
      if (password.length < 8) throw new CloudError('weak_password', 'Use at least 8 characters.');
      await authed('PUT', '/auth/v1/user', {password});
      recovery = false;
      return {passwordUpdated: true};
    }
    if (action === 'sync') {
      const accountId = id();
      if (!accountId) throw new CloudError('signed_out', 'Sign in to sync.');
      await loadAccount();
      return {synced: true};
    }
    throw new CloudError('unknown_action', 'Unknown account action.');
  }
  async function afterSignIn() {
    const result = {signedIn: true};
    try { await loadAccount(); }
    catch (error) {
      if (!id()) throw error;
      result.syncPending = true; result.code = 'sync_delayed';
    }
    return result;
  }
  function reply(requestId, result) {
    try { window.accountReply?.(requestId, JSON.stringify(result)); } catch {}
  }
  async function accountAction(action, payloadJson, requestId) {
    let result;
    try { result = await act(action, typeof payloadJson === 'string' ? parse(payloadJson) || {} : payloadJson || {}); }
    catch (error) { result = {error: error.message || 'Account request failed.', code: error.code || 'unknown'}; }
    reply(requestId, result);
    emit();
  }
  async function signOut(requestId) {
    clearTimeout(uploadTimer);
    try { await upload(); } catch {}
    const token = session?.access_token || '';
    if (session?.user?.email) localStorage.setItem(lastEmailKey, session.user.email);
    session = null;
    recovery = false;
    persistSession();
    reply(requestId, {signedOut: true});
    emit();
    if (token) request('POST', '/auth/v1/logout', {}, token).catch(() => {});
  }

  // Email links (confirm sign-up, password recovery, magic link) land here with tokens in the URL fragment.
  function consumeAuthRedirect() {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(location.search);
    const clean = () => { try { history.replaceState(null, '', location.pathname); } catch {} };
    const linkError = hash.get('error_code') || hash.get('error') || query.get('error_code') || query.get('error');
    if (linkError) {
      notice = {type: 'link-error', code: hash.get('error_code') || query.get('error_code') || linkError,
        message: (hash.get('error_description') || query.get('error_description') || '').replace(/\+/g, ' ')};
      clean();
      return null;
    }
    if (hash.get('access_token') && hash.get('refresh_token')) {
      const type = hash.get('type') || '';
      try {
        acceptSession({access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token'), expires_in: hash.get('expires_in')});
        recovery = type === 'recovery';
        notice = {type: recovery ? 'recovery' : type === 'signup' || type === 'email_change' ? 'confirmed' : 'signed-in', email: session.user.email};
      } catch (error) { notice = {type: 'link-error', code: 'incomplete_session'}; }
      clean();
      return null;
    }
    const tokenHash = query.get('token_hash');
    if (tokenHash && query.get('type')) {
      const type = query.get('type');
      clean();
      return request('POST', '/auth/v1/verify', {type, token_hash: tokenHash})
        .then(data => {
          acceptSession(data);
          recovery = type === 'recovery';
          notice = {type: recovery ? 'recovery' : 'confirmed', email: session.user.email};
        })
        .catch(error => { notice = {type: 'link-error', code: error.code}; })
        .finally(() => { try { window.accountLinkHandled?.(); } catch {} });
    }
    return null;
  }

  window.StudyBridge = {
    accountStatus: () => JSON.stringify(status()),
    accountNotice: () => { const value = notice; notice = null; return value ? JSON.stringify(value) : ''; },
    loadState: () => id() ? localStorage.getItem(cacheKey(id())) || '{}' : '{}',
    saveState: value => {
      const accountId = id();
      if (!accountId) return;
      localStorage.setItem(cacheKey(accountId), value);
      localStorage.setItem(dirtyKey(accountId), '1');
      queueUpload();
    },
    accountAction,
    accountAuth: (action, email, password, requestId) => accountAction(action, {email, password}, requestId),
    accountSignOut: signOut,
    flush: () => upload().catch(() => {}),
    openResource: url => window.open(url, '_blank', 'noopener'),
    setTheme() {}, configureReminders() {}, clearReminder() {},
    _mergeProgress: mergeProgress
  };

  const pendingLink = consumeAuthRedirect();
  // A link opened in a tab that already shows the app changes only the fragment.
  window.addEventListener('hashchange', () => {
    if (!/(access_token|error_code|error)=/.test(location.hash)) return;
    const before = id();
    Promise.resolve(consumeAuthRedirect()).then(() => {
      try { window.accountLinkHandled?.(); } catch {}
      if (id() && id() !== before) loadAccount().catch(() => {});
    });
  });
  window.addEventListener('load', () => {
    if (pendingLink) pendingLink.then(() => { if (id()) loadAccount().catch(() => {}); });
    else if (id()) loadAccount().catch(() => {});
  });
  window.addEventListener('online', () => { emit(); if (id()) loadAccount().catch(() => {}); });
  window.addEventListener('offline', emit);
  // Another tab signed in (for example after opening the confirmation link) or signed out.
  window.addEventListener('storage', event => {
    if (event.key !== sessionKey) return;
    const next = parse(event.newValue);
    if ((next?.user?.id || '') === id()) { if (next) session = next; return; }
    session = next?.user?.id ? next : null;
    recovery = false;
    emit();
  });
  document.addEventListener?.('visibilitychange', () => {
    if (document.visibilityState === 'visible' && id() && !localStorage.getItem(dirtyKey(id()))) loadAccount().catch(() => {});
  });
})();
