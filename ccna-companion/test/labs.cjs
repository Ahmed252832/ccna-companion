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

// Lab 6: DHCP server, exclusions, leases.
{
  const b = boot('dhcp');
  assert.equal(b.sim.ping('PC1', '192.168.10.1').ok, false);
  assert.match(b.sim.ping('PC1', '192.168.10.1').reason, /ipconfig \/renew/);
  assert.match(b.run('PC1', 'ipconfig /renew').slice(-1)[0].text, /no pool/);
  b.run('R1', 'en\nconf t\nip dhcp excluded-address 192.168.10.1 192.168.10.10\nip dhcp pool LAN\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 8.8.8.8\nend');
  assert.deepEqual(b.objectives(), [true, true, true, false, false, false]);
  assert.match(b.run('PC1', 'ipconfig /renew').slice(-1)[0].text, /192\.168\.10\.11[\s\S]*192\.168\.10\.1[\s\S]*8\.8\.8\.8/);
  assert.match(b.run('PC2', 'ipconfig /renew').slice(-1)[0].text, /192\.168\.10\.12/);
  assert.deepEqual(b.objectives(), [true, true, true, true, true, true]);
  assert.match(b.run('R1', 'show ip dhcp binding').slice(-1)[0].text, /192\.168\.10\.11[\s\S]*192\.168\.10\.12/);
  b.run('PC1', 'ipconfig /renew');
  assert.equal(b.sim.cfg.PC1.ip, '192.168.10.11', 'renew keeps the same lease');
  assert.ok(b.out.R1.every(l => l.cls !== 'err'), 'no errors in the DHCP config');
}
// Lab 7: standard ACL placement and implicit deny.
{
  const b = boot('acl');
  assert.ok(b.sim.ping('PC2', '192.168.2.100').ok, 'open network before the ACL');
  b.run('R1', 'en\nconf t\naccess-list 10 deny host 192.168.1.20\nint g0/1\nip access-group 10 out');
  assert.equal(b.sim.ping('PC1', '192.168.2.100').ok, false, 'implicit deny blocks everyone without permit any');
  assert.match(b.sim.ping('PC1', '192.168.2.100').reason, /access list 10/);
  b.run('R1', 'exit\naccess-list 10 permit any');
  assert.deepEqual(b.objectives(), [true, true, true, true, true]);
  assert.match(b.run('R1', 'do show access-lists').slice(-1)[0].text, /10 deny\s+192\.168\.1\.20[\s\S]*20 permit any/);
  assert.match(last(b.run('R1', 'access-list 110 permit any')), /standard access lists/);
  // Inbound on G0/0 also blocks PC2 from reaching the router itself, which the objective rejects.
  const c = boot('acl');
  c.run('R1', 'en\nconf t\naccess-list 10 deny host 192.168.1.20\naccess-list 10 permit any\nint g0/0\nip access-group 10 in');
  assert.equal(c.objectives()[3], false, 'inbound on G0/0 cuts PC2 off from the gateway too');
}
// Lab 8: default route and PAT.
{
  const b = boot('nat');
  b.run('R1', 'en\nconf t\nip route 0.0.0.0 0.0.0.0 203.0.113.2');
  const r = b.sim.ping('PC1', '198.51.100.10');
  assert.equal(r.ok, false);
  assert.match(r.reason, /reply can't get back[\s\S]*ISP has no route to 192\.168\.1\.10[\s\S]*NAT/);
  b.run('R1', 'int g0/0\nip nat inside\nint g0/1\nip nat outside\nexit\naccess-list 1 permit 192.168.1.0 0.0.0.255\nip nat inside source list 1 interface g0/1 overload\nend');
  assert.deepEqual(b.objectives(), [true, true, true, true, true]);
  assert.match(b.run('R1', 'show ip nat translations').slice(-1)[0].text, /203\.0\.113\.1:1\s+192\.168\.1\.10:1\s+198\.51\.100\.10/);
  assert.match(b.run('R1', 'show ip route').slice(-1)[0].text, /Gateway of last resort is 203\.0\.113\.2[\s\S]*S\*\s+0\.0\.0\.0\/0/);
  b.run('ISP', 'en\nconf t\nip route 192.168.1.0 255.255.255.0 203.0.113.1');
  assert.equal(b.objectives()[4], false, 'routing private space on the ISP does not count');
}
// Lab 9: EtherChannel, LACP modes, trunking across two switches.
{
  const b = boot('etherchannel');
  assert.equal(b.sim.ping('PC1', '10.1.10.12').ok, false);
  b.run('SW1', 'en\nconf t\ninterface range g0/1 - 2\nchannel-group 1 mode active');
  assert.equal(b.sim.ping('PC1', '10.1.10.12').ok, false, 'one-sided channel suspends the links');
  assert.match(b.run('SW1', 'do show etherchannel summary').slice(-1)[0].text, /Po1\(SD\)[\s\S]*Gi0\/1\(s\)/);
  b.run('SW2', 'en\nconf t\nint range gi0/1-2\nchannel-group 1 mode passive');
  assert.deepEqual(b.objectives(), [true, true, true, false, false]);
  assert.match(b.run('SW1', 'do sh etherchannel summary').slice(-1)[0].text, /Po1\(SU\)\s+LACP\s+Gi0\/1\(P\)\s+Gi0\/2\(P\)/);
  b.run('SW1', 'interface port-channel 1\nswitchport mode trunk');
  assert.equal(b.sim.ping('PC1', '10.1.10.12').ok, false, 'trunk on one side only');
  b.run('SW2', 'int po1\nsw mode trunk');
  assert.deepEqual(b.objectives(), [true, true, true, true, true]);
  assert.match(b.run('SW2', 'do show interfaces trunk').slice(-1)[0].text, /Po1\s+on\s+802\.1q/);
  const c = boot('etherchannel');
  c.run('SW1', 'en\nconf t\nint range g0/1 - 2\nchannel-group 1 mode passive');
  c.run('SW2', 'en\nconf t\nint range g0/1 - 2\nchannel-group 1 mode passive');
  assert.equal(c.sim.bundled('SW1', 'g0/1'), false, 'passive + passive never forms');
}
// Lab 10: troubleshooting a LAN with three faults.
{
  const b = boot('fix-lan');
  assert.deepEqual(b.objectives(), [false, false, false]);
  assert.match(b.run('R1', 'show ip int brief').slice(-1)[0].text, /GigabitEthernet0\/0\s+192\.168\.1\.1\s+YES manual administratively down/);
  b.run('R1', 'en\nconf t\nint g0/0\nno shut');
  assert.deepEqual(b.objectives(), [true, false, false]);
  assert.match(b.sim.ping('PC2', '192.168.1.1').reason, /VLAN/);
  assert.match(b.run('SW1', 'en\nshow vlan brief').slice(-1)[0].text, /FastEthernet0\/2 is assigned to VLAN 99, which does not exist/);
  assert.match(b.sim.ping('PC3', '192.168.1.1').reason, /reply can't get back[\s\S]*R1 has no route to 192\.168\.1\.200/);
  b.run('SW1', 'conf t\nint fa0/2\nswitchport access vlan 1');
  b.run('R1', 'ip address 192.168.1.1 255.255.255.0');
  assert.deepEqual(b.objectives(), [true, true, true]);
}
// Lab 11: troubleshooting routing.
{
  const b = boot('fix-routing');
  assert.deepEqual(b.objectives(), [false, false, false]);
  b.run('R2', 'en\nconf t\nint g0/1\nip address 10.0.0.2 255.255.255.252');
  assert.deepEqual(b.objectives(), [true, false, false]);
  b.run('R1', 'en\nconf t\nip route 192.168.2.0 255.255.255.0 10.0.0.2');
  assert.equal(b.objectives()[2], false, 'the broken route is still preferred');
  assert.match(last(b.run('R1', 'no ip route 192.168.2.0 255.255.255.0 10.0.0.9')), /No matching route/);
  b.run('R1', 'no ip route 192.168.2.0 255.255.255.0 10.0.0.3');
  assert.deepEqual(b.objectives(), [true, true, true]);
}
// Saved configurations survive a JSON round trip (labs resume from it).
{
  const b = boot('nat');
  b.run('R1', 'en\nconf t\nip route 0.0.0.0 0.0.0.0 g0/1');
  const copy = JSON.parse(JSON.stringify(b.sim.cfg));
  const lab = LABS.find(l => l.id === 'nat'), sim = makeSim(lab, copy);
  assert.equal(sim.lookup('R1', '8.8.8.8').kind, 'S', 'exit-interface default route restored');
}
for (const lab of LABS) for (const o of lab.objectives) assert.ok(o.en && o.bn && o.hint, `objective text in ${lab.id}`);
console.log(`Labs test passed: ${LABS.length} labs, IOS shell modes and errors, VLAN isolation, static and OSPF routing, SSH, DHCP, ACLs, PAT, EtherChannel and two troubleshooting labs.`);
