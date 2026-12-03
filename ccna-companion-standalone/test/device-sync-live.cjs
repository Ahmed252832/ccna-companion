const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const readline = require('node:readline');

const reader = readline.createInterface({input: process.stdin, terminal: false});
const iterator = reader[Symbol.asyncIterator]();
async function nextLine() {
  const result = await iterator.next();
  if (result.done) throw new Error('Missing input.');
  return JSON.parse(result.value);
}

(async () => {
  const {projectUrl, publishableKey, serviceRoleKey} = await nextLine();
  assert.match(projectUrl, /^https:\/\/[a-z0-9-]+\.supabase\.co$/);
  const email = `ccna-device-${crypto.randomBytes(6).toString('hex')}@example.invalid`;
  const password = crypto.randomBytes(16).toString('hex');
  let id = '';
  async function request(method, path, key, bearer, body, prefer = '') {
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
  try {
    const created = await request('POST', '/auth/v1/admin/users', serviceRoleKey, serviceRoleKey,
      {email, password, email_confirm: true});
    assert.equal(created.status, 200, JSON.stringify(created.data));
    id = created.data.id;
    const signedIn = await request('POST', '/auth/v1/token?grant_type=password', publishableKey, '', {email, password});
    assert.equal(signedIn.status, 200, JSON.stringify(signedIn.data));
    const token = signedIn.data.access_token;
    const initial = {ready: true, lang: 'en', theme: 'light', currentTopicId: 'base-1', cursor: 1,
      done: ['base-0'], minutes: 45, days: [0, 1, 2, 3, 4, 5, 6], target: '', targetChosen: true};
    const saved = await request('POST', '/rest/v1/user_progress?on_conflict=user_id', publishableKey, token,
      {user_id: id, state: initial}, 'resolution=merge-duplicates,return=minimal');
    assert.ok([200, 201, 204].includes(saved.status), JSON.stringify(saved.data));
    console.log('CCNA_TEST_USER:' + JSON.stringify({id, email, password}));
    const command = await nextLine();
    assert.equal(command.action, 'check');
    const read = await request('GET', `/rest/v1/user_progress?user_id=eq.${id}&select=state`, publishableKey, token);
    assert.equal(read.status, 200, JSON.stringify(read.data));
    console.log('CCNA_TEST_RESULT:' + JSON.stringify({done: read.data[0]?.state?.done || [],
      currentTopicId: read.data[0]?.state?.currentTopicId, minutes: read.data[0]?.state?.minutes}));
  } finally {
    if (id) {
      const removed = await request('DELETE', `/auth/v1/admin/users/${id}`, serviceRoleKey, serviceRoleKey).catch(() => ({status: 0}));
      console.log('CCNA_TEST_CLEANUP:' + JSON.stringify({deleted: removed.status >= 200 && removed.status < 300}));
    }
    reader.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
