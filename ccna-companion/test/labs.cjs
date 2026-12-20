// Checks the network-lab engine: the IOS-like shell, the reachability simulator and every lab's objectives.
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/labs.js'), 'utf8');
const ctx = vm.createContext({window: {}, document: {addEventListener() {}}, state: {lang: 'en'}, setTimeout, console});
vm.runInContext(source, ctx);
const {LABS, freshConfig, makeSim, makeShell} = ctx.window.CCNA_LABS._test;

function boot(id) {
  const lab = LABS.find(l => l.id === id), cfg = freshConfig(lab), sim = makeSim(lab, cfg), out = {}, shells = {};
  const sh = dev => (shells[dev] ??= makeShell(lab, sim, dev, out[dev] = []));
  const run = (dev, lines) => { for (const line of lines.split('\n')) sh(dev).run(line); return out[dev]; };
  const objectives = () => Array.from(lab.objectives, o => Boolean(o.check(sim)));
  return {lab, sim, run, sh, out, objectives};
}
const last = lines => lines[lines.length - 1].text;

// Lab 1: modes, errors, abbreviations, objectives.
{
  const b = boot('first-link');
  assert.deepEqual(b.objectives(), [false, false, false, false]);
  assert.match(last(b.run('R1', 'hostname R1')), /Invalid input.*enable/);
  b.run('R1', 'en\nconf t\nhostname R1');
  assert.equal(b.sh('R1').prompt(), 'R1(config)#');
  b.run('R1', 'int g0/0\nip add 192.168.1.1 255.255.255.0');
  assert.equal(b.sh('R1').prompt(), 'R1(config-if)#');
  assert.deepEqual(b.objectives(), [true, true, false, false]);
  assert.equal(b.sim.ping('PC1', '192.168.1.1').ok, false, 'interface still shut down');
  b.run('R1', 'no shut');
  assert.deepEqual(b.objectives(), [true, true, true, true]);
  assert.match(last(b.run('R1', 'ip address 192.168.1.0 255.255.255.0')), /network or broadcast/);
  assert.match(last(b.run('R1', 'ip address 192.168.1.1')), /Incomplete/);
  b.run('R1', 'end');
  assert.match(b.run('R1', 'sh ip int br').slice(-1)[0].text, /GigabitEthernet0\/0\s+192\.168\.1\.1\s+YES manual up\s+up/);
  assert.match(b.run('R1', 'ping 192.168.1.10').slice(-1)[0].text, /100 percent/);
  assert.match(b.run('PC1', 'ipconfig')[1].text, /192\.168\.1\.10/);
  b.run('R1', 'conf t\ndo show run');
  assert.ok(b.out.R1.some(l => /hostname R1/.test(l.text)), 'do show run works in config mode');
}
// Lab 2: VLAN isolation.
{
  const b = boot('vlans');
  assert.equal(b.sim.ping('PC1', '10.10.10.13').ok, true, 'all in VLAN 1 at first');
  b.run('SW1', 'enable\nconf t\nvlan 10\nname SALES\nvlan 20\nname HR\nint fa0/1\nsw mode acc\nsw acc vl 10\nint fa0/2\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/3\nswitchport mode access\nswitchport access vlan 20\nend');
  assert.deepEqual(b.objectives(), [true, true, true, true, true, true]);
  const r = b.sim.ping('PC1', '10.10.10.13');
  assert.equal(r.ok, false); assert.match(r.reason, /Nothing on PC1's LAN answers/);
  assert.match(b.run('SW1', 'show vlan brief').slice(-1)[0].text, /10\s+SALES\s+active\s+Fa0\/1, Fa0\/2/);
}
// Lab 3: static routes, with a helpful failure reason first.
{
  const b = boot('static');
  const r = b.sim.ping('PC1', '192.168.2.10');
  assert.equal(r.ok, false); assert.match(r.reason, /R1 has no route to 192\.168\.2\.10/);
  b.run('R1', 'enable\nconf t\nip route 192.168.2.0 255.255.255.0 10.0.0.2');
  const r2 = b.sim.ping('PC1', '192.168.2.10');
  assert.equal(r2.ok, false); assert.match(r2.reason, /reply can't get back.*R2 has no route/);
  b.run('R2', 'en\nconf t\nip route 192.168.1.0 255.255.255.0 10.0.0.1');
  assert.deepEqual(b.objectives(), [true, true, true]);
  assert.deepEqual([...b.sim.ping('PC1', '192.168.2.10').path], ['PC1', 'R1', 'R2', 'PC2']);
  assert.match(last(b.run('R1', 'ip route 192.168.2.1 255.255.255.0 10.0.0.2')), /Inconsistent/);
  b.run('R1', 'end'); assert.ok(b.run('R1', 'show ip route').slice(-1)[0].text.includes('S        192.168.2.0/24 [1/0] via 10.0.0.2'));
}
// Lab 4: OSPF learns routes; passive interfaces still advertise.
{
  const b = boot('ospf');
  b.run('R1', 'enable\nconf t\nrouter ospf 1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0\npassive-interface g0/0');
  assert.equal(b.sim.learned('R1').length, 0, 'no neighbor yet');
  b.run('R2', 'enable\nconf t\nrouter ospf 1\nnetwork 192.168.2.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0\npassive g0/0');
  assert.deepEqual(b.objectives(), [true, true, true, true, true]);
  b.run('R1', 'end'); assert.ok(b.run('R1', 'show ip route').slice(-1)[0].text.includes('O        192.168.2.0/24 [110/2] via 10.0.0.2'));
  assert.match(b.run('R1', 'show ip ospf neighbor').slice(-1)[0].text, /192\.168\.2\.1\s+1\s+FULL.*10\.0\.0\.2\s+GigabitEthernet0\/1/);
  b.run('R2', 'router ospf 1\npassive-interface g0/1');
  assert.equal(b.sim.ping('PC1', '192.168.2.10').ok, false, 'passive on the transit link breaks the adjacency');
}
// Lab 5: SSH hardening and saving.
{
  const b = boot('ssh');
  assert.match(b.run('R1', 'enable\nconf t\ncrypto key generate rsa modulus 2048').slice(-1)[0].text, /domain-name first/);
  b.run('R1', 'enable secret Cisco123\nip domain-name ccna.lab\ncrypto key generate rsa general-keys modulus 2048\nusername admin secret Str0ngPass\nline vty 0 4\ntransport input ssh\nlogin local\nend');
  assert.deepEqual(b.objectives(), [true, true, true, true, true, false]);
  b.run('R1', 'copy run start');
  assert.deepEqual(b.objectives(), [true, true, true, true, true, true]);
  b.run('R1', 'conf t\nhostname R1-EDGE');
  assert.equal(b.sim.cfg.R1.saved, false, 'a later change marks the config unsaved');
  b.run('R1', 'do wr');
  assert.equal(b.sim.cfg.R1.saved, true);
}
for (const lab of LABS) for (const o of lab.objectives) assert.ok(o.en && o.bn && o.hint, `objective text in ${lab.id}`);
console.log(`Labs test passed: ${LABS.length} labs, IOS shell modes and errors, VLAN isolation, static and OSPF routing with failure reasons, SSH hardening.`);
