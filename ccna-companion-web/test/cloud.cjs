const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../dist/cloud-bridge.js'), 'utf8');
const remote = new Map();
const response = (status, data) => ({ok: status < 400, status, text: async () => data === null ? '' : JSON.stringify(data)});
async function api(url, options) {
  const path = new URL(url).pathname;
  if (path === '/auth/v1/token') {
    const body = JSON.parse(options.body);
    const name = body.email?.split('@')[0] || 'unknown';
    return response(200, {access_token: `access-${name}`, refresh_token: `refresh-${name}`, expires_in: 3600, user: {id: `user-${name}`, email: body.email}});
  }
  if (path === '/rest/v1/user_progress' && options.method === 'GET') {
    const id = new URL(url).searchParams.get('user_id').slice(3);
    return response(200, remote.has(id) ? [{state: remote.get(id)}] : []);
  }
  if (path === '/rest/v1/user_progress' && options.method === 'POST') {
    const body = JSON.parse(options.body);
    remote.set(body.user_id, body.state);
    return response(201, null);
  }
  if (path === '/auth/v1/logout') return response(204, null);
  throw new Error(`Unexpected request: ${options.method} ${url}`);
}

function browser(initial = {}) {
  const storage = new Map(Object.entries(initial));
  const replies = [];
  const events = {};
  const window = {
    CCNA_CLOUD_CONFIG: {supabaseUrl: 'https://sample.supabase.co', publishableKey: 'sb_publishable_test'},
    addEventListener: (type, handler) => { events[type] = handler; },
    accountReply: (id, raw) => replies.push({id, ...JSON.parse(raw)})
  };
  const context = vm.createContext({window, fetch: api, Date, JSON, URL,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    },
    setTimeout: () => 1, clearTimeout: () => {}
  });
  vm.runInContext(source, context);
  return {bridge: window.StudyBridge, storage, replies, events};
}

(async () => {
  const a = browser({'ccna-state': JSON.stringify({ready: true, done: ['base-0']})});
  assert.equal(a.bridge.accountStatus().includes('"signedIn":false'), true);
  await a.bridge.accountAuth('signin', 'alice@example.com', 'password', 1);
  assert.equal(a.replies[0].signedIn, true);
  assert.deepEqual(remote.get('user-alice').done, ['base-0']);
  a.bridge.saveState(JSON.stringify({ready: true, done: ['base-0', 'base-1']}));
  await a.bridge.flush();
  assert.deepEqual(remote.get('user-alice').done, ['base-0', 'base-1']);
  await a.bridge.accountSignOut(2);
  assert.equal(a.bridge.loadState(), '{}');
  await a.bridge.accountAuth('signin', 'bob@example.com', 'password', 3);
  assert.equal(JSON.parse(a.bridge.loadState()).done, undefined);
  assert.equal(remote.get('user-bob').done, undefined);
  const otherPhone = browser();
  await otherPhone.bridge.accountAuth('signin', 'alice@example.com', 'password', 4);
  assert.deepEqual(JSON.parse(otherPhone.bridge.loadState()).done, ['base-0', 'base-1']);
  console.log('Cloud bridge passed: guest migration, upload, account separation, and cross-device restore.');
})().catch(error => { console.error(error); process.exitCode = 1; });
