const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const readline = require('node:readline');

async function readInput() {
  const lines = readline.createInterface({input: process.stdin, terminal: false});
  for await (const line of lines) { lines.close(); return JSON.parse(line); }
  throw new Error('Missing test configuration.');
}

(async () => {
  const {projectUrl, publishableKey, serviceRoleKey} = await readInput();
  assert.match(projectUrl, /^https:\/\/[a-z0-9-]+\.supabase\.co$/);
  assert.match(publishableKey, /^sb_publishable_[A-Za-z0-9_-]+$/);
  assert.ok(serviceRoleKey && serviceRoleKey.split('.').length === 3);

  async function request(method, path, key, bearer, body, prefer) {
    const headers = {apikey: key, Accept: 'application/json'};
    if (bearer) headers.Authorization = `Bearer ${bearer}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (prefer) headers.Prefer = prefer;
    const response = await fetch(projectUrl + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
    const raw = await response.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = raw; }
    return {status: response.status, data};
  }

  const users = [];
  const suffix = crypto.randomBytes(8).toString('hex');
  const password = crypto.randomBytes(24).toString('base64url');
  try {
    for (const name of ['alice', 'bob']) {
      const email = `ccna-${name}-${suffix}@example.invalid`;
      const created = await request('POST', '/auth/v1/admin/users', serviceRoleKey, serviceRoleKey, {email, password, email_confirm: true});
      assert.equal(created.status, 200, `Could not create ${name} test user: ${JSON.stringify(created.data)}`);
      assert.ok(created.data.id);
      users.push({id: created.data.id, email});
    }
    for (const user of users) {
      const signedIn = await request('POST', '/auth/v1/token?grant_type=password', publishableKey, '', {email: user.email, password});
      assert.equal(signedIn.status, 200, `Could not sign in ${user.email}: ${JSON.stringify(signedIn.data)}`);
      user.token = signedIn.data.access_token;
      user.refreshToken = signedIn.data.refresh_token;
      assert.ok(user.token);
    }
    const [alice, bob] = users;
    const refreshed = await request('POST', '/auth/v1/token?grant_type=refresh_token', publishableKey, '', {refresh_token: alice.refreshToken});
    assert.equal(refreshed.status, 200);
    assert.equal(refreshed.data.user.id, alice.id);
    alice.token = refreshed.data.access_token;
    const saved = await request('POST', '/rest/v1/user_progress?on_conflict=user_id', publishableKey, alice.token,
      {user_id: alice.id, state: {ready: true, done: ['base-0']}}, 'resolution=merge-duplicates,return=minimal');
    assert.ok([200, 201, 204].includes(saved.status), `Own progress save failed: ${JSON.stringify(saved.data)}`);
    const own = await request('GET', `/rest/v1/user_progress?user_id=eq.${alice.id}&select=state`, publishableKey, alice.token);
    assert.equal(own.status, 200);
    assert.deepEqual(own.data[0].state.done, ['base-0']);
    const other = await request('GET', `/rest/v1/user_progress?user_id=eq.${alice.id}&select=state`, publishableKey, bob.token);
    assert.equal(other.status, 200);
    assert.deepEqual(other.data, [], 'Other account could read Alice’s progress');
    const blocked = await request('POST', '/rest/v1/user_progress?on_conflict=user_id', publishableKey, bob.token,
      {user_id: alice.id, state: {ready: false}}, 'resolution=merge-duplicates,return=minimal');
    assert.ok(blocked.status >= 400, 'Other account could overwrite Alice’s progress');
    console.log('Live Supabase test passed: sign-in, token refresh, own save and restore, and cross-account read/write isolation.');
  } finally {
    for (const user of users) {
      const removed = await request('DELETE', `/auth/v1/admin/users/${user.id}`, serviceRoleKey, serviceRoleKey).catch(() => ({status: 0}));
      if (removed.status < 200 || removed.status >= 300) process.stderr.write(`Could not remove temporary test user ${user.id}; HTTP ${removed.status}\n`);
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
