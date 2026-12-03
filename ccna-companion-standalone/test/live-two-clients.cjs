const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const readline = require('node:readline');

async function readInput() {
  const reader = readline.createInterface({input: process.stdin, terminal: false});
  for await (const line of reader) { reader.close(); return JSON.parse(line); }
  throw new Error('Missing account configuration.');
}

const source = fs.readFileSync(path.join(__dirname, '../dist/cloud-bridge.js'), 'utf8');
function client(projectUrl, publishableKey) {
  const values = new Map();
  const replies = [];
  const window = {
    CCNA_CLOUD_CONFIG: {supabaseUrl: projectUrl, publishableKey},
    addEventListener() {},
    accountReply: (id, raw) => replies.push(JSON.parse(raw))
  };
  const localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  vm.runInNewContext(source, {window, localStorage, fetch, Date, JSON, URL, setTimeout, clearTimeout});
  return {bridge: window.StudyBridge, replies};
}

(async () => {
  const {projectUrl, publishableKey, email, password} = await readInput();
  const first = client(projectUrl, publishableKey);
  await first.bridge.accountAuth('signin', email, password, 1);
  assert.equal(first.replies[0].signedIn, true, JSON.stringify(first.replies[0]));
  const initial = JSON.parse(first.bridge.loadState());
  assert.deepEqual(initial.done, ['base-0']);

  first.bridge.saveState(JSON.stringify({...initial, done: ['base-0', 'base-1'], currentTopicId: 'base-2', cursor: 2}));
  await first.bridge.flush();

  const second = client(projectUrl, publishableKey);
  await second.bridge.accountAuth('signin', email, password, 2);
  assert.equal(second.replies[0].signedIn, true, JSON.stringify(second.replies[0]));
  const restored = JSON.parse(second.bridge.loadState());
  assert.deepEqual(restored.done, ['base-0', 'base-1']);

  second.bridge.saveState(JSON.stringify({...restored, done: ['base-0', 'base-1', 'base-2'], currentTopicId: 'base-3', cursor: 3}));
  await second.bridge.flush();

  const firstReopened = client(projectUrl, publishableKey);
  await firstReopened.bridge.accountAuth('signin', email, password, 3);
  assert.equal(firstReopened.replies[0].signedIn, true, JSON.stringify(firstReopened.replies[0]));
  assert.deepEqual(JSON.parse(firstReopened.bridge.loadState()).done, ['base-0', 'base-1', 'base-2']);
  console.log('Two independent clients passed: initial cloud restore, A→B sync, and B→A sync.');
})().catch(error => { console.error(error); process.exitCode = 1; });
