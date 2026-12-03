(() => {
  const config = window.CCNA_CLOUD_CONFIG || {};
  const baseUrl = String(config.supabaseUrl || '').trim().replace(/\/+$/, '');
  const key = String(config.publishableKey || '').trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(baseUrl) || !key || key.startsWith('sb_secret_')) return;

  const sessionKey = 'ccna-cloud-session-v1';
  const claimedKey = 'ccna-cloud-guest-claimed-v1';
  const cacheKey = id => `ccna-state:${id}`;
  const dirtyKey = id => `ccna-cloud-dirty:${id}`;
  let session = parse(localStorage.getItem(sessionKey));
  let uploadTimer = null;
  let refreshTask = null;

  function parse(value) { try { return JSON.parse(value); } catch { return null; } }
  function id() { return session?.user?.id || ''; }
  function persistSession() { if (session) localStorage.setItem(sessionKey, JSON.stringify(session)); else localStorage.removeItem(sessionKey); }
  function status() { return {enabled: true, signedIn: Boolean(id()), email: session?.user?.email || '', syncPending: Boolean(id() && localStorage.getItem(dirtyKey(id())))}; }
  function cacheState(value) {
    const copy = value && typeof value === 'object' && !Array.isArray(value) ? {...value} : {};
    if (copy.timer?.startedAt) copy.timer = {...copy.timer, startedAt: 0};
    return copy;
  }
  async function request(method, path, body, bearer = '', prefer = '') {
    const headers = {'apikey': key, 'Accept': 'application/json'};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (bearer) headers.Authorization = `Bearer ${bearer}`;
    if (prefer) headers.Prefer = prefer;
    const response = await fetch(baseUrl + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
    const raw = await response.text();
    const data = parse(raw);
    if (!response.ok) throw new Error(data?.msg || data?.message || data?.error_description || `Cloud request failed (${response.status})`);
    return data ?? raw;
  }
  function acceptSession(data, fallbackEmail = '') {
    if (!data?.access_token || !data?.refresh_token || !data?.user?.id) throw new Error('Sign-in did not return a complete session.');
    session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + Math.max(60, Number(data.expires_in || 3600) - 60) * 1000,
      user: {id: data.user.id, email: data.user.email || fallbackEmail}
    };
    persistSession();
  }
  async function accessToken() {
    if (!id()) throw new Error('Sign in to sync.');
    if (session.access_token && Date.now() < session.expires_at) return session.access_token;
    if (!refreshTask) refreshTask = request('POST', '/auth/v1/token?grant_type=refresh_token', {refresh_token: session.refresh_token})
      .then(data => { acceptSession({...data, user: data.user || session.user}); return session.access_token; })
      .finally(() => { refreshTask = null; });
    return refreshTask;
  }
  async function fetchRemote(accountId) {
    const rows = await request('GET', `/rest/v1/user_progress?user_id=eq.${encodeURIComponent(accountId)}&select=state`, undefined, await accessToken());
    return Array.isArray(rows) && rows.length ? cacheState(rows[0].state) : null;
  }
  async function upload() {
    const accountId = id();
    if (!accountId || !localStorage.getItem(dirtyKey(accountId))) return;
    const snapshot = localStorage.getItem(cacheKey(accountId)) || '{}';
    await request('POST', '/rest/v1/user_progress?on_conflict=user_id', {user_id: accountId, state: parse(snapshot) || {}}, await accessToken(), 'resolution=merge-duplicates,return=minimal');
    if (id() === accountId && localStorage.getItem(cacheKey(accountId)) === snapshot) localStorage.removeItem(dirtyKey(accountId));
    else queueUpload();
  }
  function queueUpload() {
    clearTimeout(uploadTimer);
    uploadTimer = setTimeout(() => { upload().catch(() => {}); }, 1500);
  }
  async function loadAccount() {
    const accountId = id();
    if (!accountId) return;
    if (localStorage.getItem(dirtyKey(accountId))) { await upload(); return; }
    const remote = await fetchRemote(accountId);
    if (id() !== accountId) return;
    if (localStorage.getItem(dirtyKey(accountId))) { await upload(); return; }
    if (remote) {
      localStorage.setItem(cacheKey(accountId), JSON.stringify(remote));
    } else {
      const guest = !localStorage.getItem(claimedKey) && !localStorage.getItem(cacheKey(accountId))
        ? localStorage.getItem('ccna-state') : null;
      localStorage.setItem(cacheKey(accountId), guest || localStorage.getItem(cacheKey(accountId)) || '{}');
      localStorage.setItem(dirtyKey(accountId), '1');
      await upload();
    }
    localStorage.setItem(claimedKey, '1');
    window.accountRemoteUpdated?.();
  }
  async function auth(action, email, password, requestId) {
    const result = {};
    try {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail.includes('@') || String(password || '').length < 6) throw new Error('Enter a valid email and a password of at least 6 characters.');
      const path = action === 'signup' ? '/auth/v1/signup' : action === 'signin' ? '/auth/v1/token?grant_type=password' : '';
      if (!path) throw new Error('Unknown account action.');
      const data = await request('POST', path, {email: cleanEmail, password});
      if (!data?.access_token) result.pendingConfirmation = true;
      else {
        acceptSession(data, cleanEmail);
        try { await loadAccount(); }
        catch (error) { result.syncPending = true; result.error = `Signed in, but cloud progress could not load: ${error.message}`; }
        result.signedIn = true;
      }
    } catch (error) { result.error = error.message || 'Could not sign in.'; }
    window.accountReply?.(requestId, JSON.stringify(result));
  }
  async function signOut(requestId) {
    clearTimeout(uploadTimer);
    try { await upload(); } catch {}
    const token = session?.access_token || '';
    session = null;
    persistSession();
    window.accountReply?.(requestId, JSON.stringify({signedOut: true}));
    if (token) request('POST', '/auth/v1/logout', {}, token).catch(() => {});
  }

  window.StudyBridge = {
    accountStatus: () => JSON.stringify(status()),
    loadState: () => id() ? localStorage.getItem(cacheKey(id())) || '{}' : '{}',
    saveState: value => {
      const accountId = id();
      if (!accountId) return;
      localStorage.setItem(cacheKey(accountId), value);
      localStorage.setItem(dirtyKey(accountId), '1');
      queueUpload();
    },
    accountAuth: auth,
    accountSignOut: signOut,
    flush: () => upload().catch(() => {}),
    openResource: url => window.open(url, '_blank', 'noopener'),
    setTheme() {}, configureReminders() {}, clearReminder() {}
  };
  window.addEventListener('load', () => { if (id()) loadAccount().catch(() => {}); });
  window.addEventListener('online', () => { if (id()) loadAccount().catch(() => {}); });
})();
