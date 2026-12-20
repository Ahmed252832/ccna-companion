// Checks the practice tools: subnetting answers (thousands of random questions) and IOS command matching.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/tools.js'), 'utf8');
const ctx = vm.createContext({window: {}, document: {addEventListener() {}}, state: {lang: 'en'}, setTimeout, clearInterval, setInterval, console});
vm.runInContext(source, ctx);
const T = ctx.window.CCNA_TOOLS._test;

// Deterministic random for repeatable runs.
let seed = 42; T.setRandom(() => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; });

// Known values.
assert.equal(T.intToIp(T.networkOf(T.ipToInt('172.16.45.130'), 27)), '172.16.45.128');
assert.equal(T.intToIp(T.broadcastOf(T.ipToInt('172.16.45.130'), 27)), '172.16.45.159');
assert.equal(T.intToIp(T.networkOf(T.ipToInt('10.77.200.9'), 13)), '10.72.0.0');
assert.equal(T.intToIp(T.broadcastOf(T.ipToInt('10.77.200.9'), 13)), '10.79.255.255');
assert.equal(T.usable(30), 2); assert.equal(T.usable(24), 254); assert.equal(T.usable(8), 16777214);
assert.equal(T.intToIp(T.maskOf(21)), '255.255.248.0');
assert.equal(T.prefixForHosts(50), 26); assert.equal(T.prefixForHosts(62), 26); assert.equal(T.prefixForHosts(63), 25); assert.equal(T.prefixForHosts(2), 30);

// Random questions: dump for an independent check, and each correct answer must be accepted.
const dump = [];
for (let i = 0; i < 3000; i++) {
  const q = T.makeSubnetQuestion(i % 2 ? 'easy' : 'all');
  assert.ok(T.checkSubnetAnswer(q, q.answer), `answer accepted: ${q.type}`);
  assert.ok(q.steps.length >= 2 && q.prompt.length > 10);
  dump.push({type: q.type, prompt: q.prompt.replace(/<[^>]+>/g, ''), answer: q.answer});
}
fs.writeFileSync(process.env.TOOLS_DUMP || '/dev/null', JSON.stringify(dump));
const q1 = {input: 'prefix', answer: '/26'}; assert.ok(T.checkSubnetAnswer(q1, '26')); assert.ok(T.checkSubnetAnswer(q1, ' /26 ')); assert.ok(!T.checkSubnetAnswer(q1, '/25'));
const q2 = {input: 'num', answer: '16777214'}; assert.ok(T.checkSubnetAnswer(q2, '16,777,214'));
const q3 = {input: 'yesno', answer: 'yes'}; assert.ok(T.checkSubnetAnswer(q3, 'Y')); assert.ok(T.checkSubnetAnswer(q3, 'হ্যাঁ')); assert.ok(!T.checkSubnetAnswer(q3, 'no'));

// IOS command matching with abbreviations, interface names and exact arguments.
const find = id => T.CLI.find(x => x.id === id);
const ok = (id, input) => assert.ok(T.checkCli(find(id), input), `${id} should accept "${input}"`);
const bad = (id, input) => assert.ok(!T.checkCli(find(id), input), `${id} should reject "${input}"`);
ok('conft', 'configure terminal'); ok('conft', 'conf t'); ok('conft', 'CONFIG T'); bad('conft', 'c t'); bad('conft', 'configure');
ok('intg', 'interface GigabitEthernet0/0'); ok('intg', 'int g0/0'); ok('intg', 'int gi 0/0'); ok('intg', 'interface gig0/0'); bad('intg', 'int g0/1'); bad('intg', 'int fa0/0');
ok('noshut', 'no shut'); ok('noshut', 'no shutdown'); bad('noshut', 'shutdown');
ok('accessvlan', 'switchport access vlan 10'); ok('accessvlan', 'sw acc vl 10'); bad('accessvlan', 'switchport access vlan 20'); bad('accessvlan', 'switchport access vlan');
ok('save', 'copy run start'); ok('save', 'wr'); ok('save', 'write mem'); bad('save', 'copy start run');
ok('showrun', 'sh run'); ok('ipbrief', 'sh ip int br'); ok('ospfnei', 'show ip ospf nei');
ok('pat', 'ip nat inside source list 1 interface g0/1 overload'); ok('pat', 'ip nat in so list 1 int gigabitethernet0/1 over'); bad('pat', 'ip nat inside source list 1 interface g0/1');
ok('network', 'network 10.0.0.0 0.0.0.255 area 0'); bad('network', 'network 10.0.0.0 255.255.255.0 area 0');
ok('default', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1'); ok('passive', 'passive-interface g0/1'); ok('passive', 'passive g 0/1');
ok('domain', 'ip domain-name example.com'); ok('domain', 'ip domain name example.com');
ok('rsa', 'crypto key generate rsa modulus 2048'); ok('rsa', 'cry key gen rsa general-keys mod 2048');
ok('hostname', 'hostname R1'); bad('hostname', 'hostname R2'); bad('hostname', 'hostname');
ok('ipv6addr', 'ipv6 address 2001:DB8:1::1/64');
for (const task of T.CLI) {
  assert.ok(task.en && task.bn && task.why && task.whyBn && task.prompt, `text for ${task.id}`);
  for (const pattern of task.answers) assert.ok(T.checkCli(task, T.displayCommand(pattern)), `${task.id} accepts its own shown answer`);
  assert.ok(T.CLI_TOPICS.some(x => x[0] === task.topic), `topic for ${task.id}`);
}
assert.equal(new Set(T.CLI.map(x => x.id)).size, T.CLI.length, 'unique ids');
console.log(`Tools test passed: 3000 random subnetting questions, ${T.CLI.length} IOS commands with abbreviations and interface names.`);
