// Unit checks for the web account bridge (dist/cloud-bridge.js) against an in-memory Supabase.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../dist/cloud-bridge.js'), 'utf8');
const remote = new Map();
const remoteAt = new Map();
const users = new Map([['carol@example.com', {confirmed: false}]]);
const control = {revoked: false, offline: false, clock: 0};
const response = (status, data) => ({ok: status < 400, status, text: async () => data === null ? '' : JSON.stringify(data)});
const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = (sub, email) => `${b64({alg: 'none'})}.${b64({sub, email, exp: Math.floor(Date.now() / 1000) + 3600})}.sig`;

async function api(url, options) {
  if (control.offline) throw new TypeError('Failed to fetch');
  const parsed = new URL(url);
  const route = parsed.pathname;
  const body = options.body ? JSON.parse(options.body) : {};
  const bearer = (options.headers.Authorization || '').replace('Bearer ', '');
  if (route === '/auth/v1/token' && parsed.searchParams.get('grant_type') === 'password') {
    if (body.password === 'wrong') return response(400, {code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials'});
    if (users.get(body.email)?.confirmed === false) return response(400, {msg: 'Email not confirmed'});
    const name = body.email.split('@')[0];
    return response(200, {access_token: `access-${name}`, refresh_token: `refresh-${name}`, expires_in: 3600, user: {id: `user-${name}`, email: body.email}});
  }
  if (route === '/auth/v1/token') {
    if (control.revoked) return response(400, {code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found'});
    const name = body.refresh_token.replace('refresh-', '');
    return response(200, {access_token: `access-${name}`, refresh_token: `refresh-${name}`, expires_in: 3600, user: {id: `user-${name}`, email: `${name}@example.com`}});
  }
  if (route === '/auth/v1/signup') {
    assert.ok(parsed.searchParams.get('redirect_to'), 'sign-up sends redirect_to');
    if (users.has(body.email)) return response(200, {id: 'obfuscated', email: body.email, identities: []});
    users.set(body.email, {confirmed: false});
    return response(200, {id: 'new', email: body.email, identities: [{id: 'x'}]});
  }
  if (route === '/auth/v1/recover' || route === '/auth/v1/resend') return response(200, {});
  if (route === '/auth/v1/user' && options.method === 'PUT') return response(200, {id: 'user-alice'});
  if (route === '/rest/v1/user_progress') {
    const owner = bearer.startsWith('eyJ') ? JSON.parse(Buffer.from(bearer.split('.')[1], 'base64url')).sub : bearer.replace('access-', 'user-');
    if (options.method === 'GET') {
      const id = parsed.searchParams.get('user_id').slice(3);
      assert.equal(id, owner);
      return response(200, remote.has(id) ? [{state: remote.get(id), updated_at: remoteAt.get(id)}] : []);
    }
    if (options.method === 'PATCH') {
      const id = parsed.searchParams.get('user_id').slice(3);
      assert.equal(id, owner);
      if (!remote.has(id) || `eq.${remoteAt.get(id)}` !== parsed.searchParams.get('updated_at')) return response(200, []);
      const at = `t${++control.clock}`;
      remote.set(id, body.state);
      remoteAt.set(id, at);
      return response(200, [{updated_at: at}]);
    }
    if (options.method === 'POST') {
      assert.equal(body.user_id, owner);
      const at = `t${++control.clock}`;
      remote.set(body.user_id, body.state);
      remoteAt.set(body.user_id, at);
      return response(201, [{updated_at: at}]);
    }
  }
  if (route === '/auth/v1/logout') return response(204, null);
  throw new Error(`Unexpected request: ${options.method} ${url}`);
}

function browser(initial = {}, href = 'https://ccna.example/') {
  const storage = new Map(Object.entries(initial));
  const replies = [];
  const events = {};
  const statusEvents = [];
  const loc = new URL(href);
  const location = {get href() { return loc.href; }, get origin() { return loc.origin; }, get pathname() { return loc.pathname; }, get search() { return loc.search; }, get hash() { return loc.hash; }};
  const window = {
    CCNA_CLOUD_CONFIG: {supabaseUrl: 'https://sample.supabase.co', publishableKey: 'sb_publishable_test'},
    addEventListener: (type, handler) => { events[type] = handler; },
    accountReply: (id, raw) => replies.push({id, ...JSON.parse(raw)}),
    accountStatusChanged: () => statusEvents.push(1)
  };
  const context = vm.createContext({window, fetch: api, Date, JSON, URL, URLSearchParams, Promise, location,
    history: {replaceState: (a, b, next) => { loc.hash = ''; loc.search = ''; }},
    navigator: {onLine: true}, document: {addEventListener() {}, visibilityState: 'visible'},
    atob: value => Buffer.from(value, 'base64').toString('binary'), escape,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    },
    setTimeout: () => 1, clearTimeout: () => {}
  });
  vm.runInContext(source, context);
  const act = async (action, payload, id) => { await window.StudyBridge.accountAction(action, JSON.stringify(payload), id); return replies.find(r => r.id === id); };
  return {bridge: window.StudyBridge, storage, replies, events, statusEvents, act, status: () => JSON.parse(window.StudyBridge.accountStatus()), loc};
}

(async () => {
  // Guest progress migrates to the first account; accounts stay separate; another device restores.
  const a = browser({'ccna-state': JSON.stringify({ready: true, done: ['base-0']})});
  assert.equal(a.status().signedIn, false);
  await a.bridge.accountAuth('signin', 'alice@example.com', 'password', 1);
  assert.equal(a.replies[0].signedIn, true);
  assert.deepEqual(remote.get('user-alice').done, ['base-0']);
  assert.ok(a.status().lastSyncedAt > 0, 'records last sync time');
  a.bridge.saveState(JSON.stringify({ready: true, done: ['base-0', 'base-1']}));
  assert.equal(a.status().syncPending, true);
  await a.bridge.flush();
  assert.deepEqual(remote.get('user-alice').done, ['base-0', 'base-1']);
  assert.equal(a.status().syncPending, false);
  await a.bridge.accountSignOut(2);
  assert.equal(a.bridge.loadState(), '{}');
  assert.equal(a.status().lastEmail, 'alice@example.com', 'remembers the last email after sign-out');
  await a.bridge.accountAuth('signin', 'bob@example.com', 'password', 3);
  assert.equal(JSON.parse(a.bridge.loadState()).done, undefined);
  assert.equal(remote.get('user-bob').done, undefined);
  const otherPhone = browser();
  await otherPhone.bridge.accountAuth('signin', 'alice@example.com', 'password', 4);
  assert.deepEqual(JSON.parse(otherPhone.bridge.loadState()).done, ['base-0', 'base-1']);

  // Error codes are normalised so the UI can translate them.
  const c = browser();
  assert.equal((await c.act('signin', {email: 'alice@example.com', password: 'wrong'}, 1)).code, 'invalid_credentials');
  assert.equal((await c.act('signin', {email: 'carol@example.com', password: 'secret123'}, 2)).code, 'email_not_confirmed');
  assert.equal((await c.act('signin', {email: 'not-an-email', password: 'x'}, 3)).code, 'email_address_invalid');
  assert.equal((await c.act('signup', {email: 'dave@example.com', password: 'short'}, 4)).code, 'weak_password');
  assert.equal((await c.act('signup', {email: 'dave@example.com', password: 'long-enough-1'}, 5)).pendingConfirmation, true);
  assert.equal((await c.act('signup', {email: 'dave@example.com', password: 'long-enough-1'}, 6)).code, 'user_already_exists');
  assert.equal((await c.act('recover', {email: 'dave@example.com'}, 7)).sent, true);
  assert.equal((await c.act('resend', {email: 'dave@example.com'}, 8)).sent, true);
  control.offline = true;
  assert.equal((await c.act('signin', {email: 'alice@example.com', password: 'secret123'}, 9)).code, 'server_unreachable', 'online but server unreachable');
  control.offline = false;

  // A revoked refresh token signs the device out (keeping its cache) instead of failing silently forever.
  const d = browser();
  await d.act('signin', {email: 'erin@example.com', password: 'secret123'}, 1);
  const session = JSON.parse(d.storage.get('ccna-cloud-session-v1'));
  d.storage.set('ccna-cloud-session-v1', JSON.stringify({...session, expires_at: 0}));
  const d2 = browser(Object.fromEntries(d.storage));
  control.revoked = true;
  assert.equal((await d2.act('sync', {}, 1)).code, 'refresh_token_not_found');
  control.revoked = false;
  assert.equal(d2.status().signedIn, false);
  assert.equal(JSON.parse(d2.bridge.accountNotice()).type, 'expired');
  assert.ok(d2.storage.get('ccna-state:user-erin'), 'cached progress kept after expiry');

  // Email confirmation and password-recovery links sign the browser in from the URL fragment.
  const link = browser({}, `https://ccna.example/#access_token=${jwt('user-frank', 'frank@example.com')}&refresh_token=refresh-frank&expires_in=3600&type=signup`);
  assert.equal(link.status().signedIn, true);
  assert.equal(link.status().email, 'frank@example.com');
  assert.equal(JSON.parse(link.bridge.accountNotice()).type, 'confirmed');
  assert.equal(link.loc.hash, '', 'tokens are removed from the address bar');
  const reset = browser({}, `https://ccna.example/#access_token=${jwt('user-frank', 'frank@example.com')}&refresh_token=refresh-frank&expires_in=3600&type=recovery`);
  assert.equal(reset.status().recovery, true);
  assert.equal((await reset.act('update-password', {password: 'brand-new-pass'}, 1)).passwordUpdated, true);
  assert.equal(reset.status().recovery, false);
  const expired = browser({}, 'https://ccna.example/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
  assert.equal(JSON.parse(expired.bridge.accountNotice()).code, 'otp_expired');

  // Offline edits on two devices are merged rather than overwritten.
  const p1 = browser();
  await p1.act('signin', {email: 'gina@example.com', password: 'secret123'}, 1);
  p1.bridge.saveState(JSON.stringify({ready: true, done: ['base-0'], studySecondsByDay: {'2026-12-01': 600}}));
  await p1.bridge.flush();
  const p2 = browser();
  await p2.act('signin', {email: 'gina@example.com', password: 'secret123'}, 1);
  p1.bridge.saveState(JSON.stringify({ready: true, done: ['base-0', 'base-1'], studySecondsByDay: {'2026-12-01': 900}}));
  p2.bridge.saveState(JSON.stringify({ready: true, done: ['base-0', 'base-9'], studySecondsByDay: {'2026-12-01': 600, '2026-12-02': 300}, questionStats: {q1: {attempts: 1, correct: 1}}}));
  await p2.bridge.flush();
  await p1.act('sync', {}, 2).catch(() => {});
  await p1.events.online();
  const merged = remote.get('user-gina');
  assert.deepEqual([...merged.done].sort(), ['base-0', 'base-1', 'base-9']);
  assert.equal(merged.studySecondsByDay['2026-12-01'], 900);
  assert.equal(merged.studySecondsByDay['2026-12-02'], 300);
  assert.ok(merged.questionStats.q1);
  // Both devices online: a save from a device that hasn't seen the other's change is merged, not overwritten.
  const h1 = browser(), h2 = browser();
  await h1.act('signin', {email: 'hana@example.com', password: 'secret123'}, 1);
  await h2.act('signin', {email: 'hana@example.com', password: 'secret123'}, 1);
  h2.bridge.saveState(JSON.stringify({ready: true, done: ['base-0', 'base-5']}));
  await h2.bridge.flush();
  h1.bridge.saveState(JSON.stringify({ready: true, done: ['base-0', 'base-2']}));
  await h1.bridge.flush();
  assert.deepEqual([...remote.get('user-hana').done].sort(), ['base-0', 'base-2', 'base-5']);
  assert.deepEqual([...JSON.parse(h1.bridge.loadState()).done].sort(), ['base-0', 'base-2', 'base-5']);
  console.log('Cloud bridge passed: guest migration, upload, account separation, cross-device restore, error codes, session expiry, email links, password reset, offline merge, and online conflict merge.');
})().catch(error => { console.error(error); process.exitCode = 1; });
