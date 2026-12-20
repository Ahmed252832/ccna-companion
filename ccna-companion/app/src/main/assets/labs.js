// Interactive network labs: a small IOS-like shell per device, a reachability simulator and guided objectives.
// Loaded after app.js and tools.js; uses state, save, render and esc from app.js at runtime.
(function () {
  'use strict';
  const T = {
    en: {
      labsTitle: 'Network labs', labsIntro: 'Configure real-looking routers and switches, then test with ping.',
      back: '← Back to practice', backLabs: '← All labs', objectives: 'Objectives', console: 'Console', clickDevice: 'Tap a device to open its console.',
      pingTest: 'Ping test', from: 'From', to: 'To', ping: 'Ping', hint: 'Hint', reset: 'Reset lab', resetConfirm: 'Reset this lab? Your configuration in it will be cleared.',
      done: 'Lab complete!', doneText: 'Every objective is met.', completed: 'Completed', start: 'Start', continueLab: 'Continue', labsDone: 'labs completed',
      nextHint: 'Try this next', allDoneHint: 'All objectives are complete.', success: 'Ping succeeded', failure: 'Ping failed', path: 'Path',
      level: ['Beginner', 'Intermediate', 'Advanced'], objectivesShort: 'objectives', build: 'Build and configure', fixSection: 'Troubleshoot', fixTag: 'Troubleshooting', diagnose: 'Where to look', showFix: 'Show the fix', hideFix: 'Hide the fix', fixLabel: 'Fix', restored: 'Restored your saved configuration. Use Reset lab to start over.', inProgress: 'In progress', commandsTip: 'Tip: ↑ ↓ repeat earlier commands, Tab completes a keyword.'
    },
    bn: {
      labsTitle: 'নেটওয়ার্ক ল্যাব', labsIntro: 'আসলের মতো রাউটার আর সুইচ কনফিগার করো, তারপর ping দিয়ে পরীক্ষা করো।',
      back: '← প্র্যাকটিসে ফিরে যাও', backLabs: '← সব ল্যাব', objectives: 'লক্ষ্য', console: 'কনসোল', clickDevice: 'কনসোল খুলতে একটি ডিভাইসে ট্যাপ করো।',
      pingTest: 'Ping পরীক্ষা', from: 'থেকে', to: 'পর্যন্ত', ping: 'Ping', hint: 'ইঙ্গিত', reset: 'ল্যাব রিসেট', resetConfirm: 'ল্যাবটি রিসেট করবে? এর কনফিগারেশন মুছে যাবে।',
      done: 'ল্যাব সম্পূর্ণ!', doneText: 'সব লক্ষ্য পূরণ হয়েছে।', completed: 'সম্পূর্ণ', start: 'শুরু করো', continueLab: 'চালিয়ে যাও', labsDone: 'ল্যাব সম্পূর্ণ',
      nextHint: 'এরপর এটা চেষ্টা করো', allDoneHint: 'সব লক্ষ্য পূরণ হয়েছে।', success: 'Ping সফল', failure: 'Ping ব্যর্থ', path: 'পথ',
      level: ['শুরু', 'মাঝারি', 'উন্নত'], objectivesShort: 'লক্ষ্য', build: 'তৈরি ও কনফিগার', fixSection: 'সমস্যা সমাধান', fixTag: 'সমস্যা সমাধান', diagnose: 'কোথায় দেখবে', showFix: 'সমাধান দেখাও', hideFix: 'সমাধান লুকাও', fixLabel: 'সমাধান', restored: 'তোমার সেভ করা কনফিগারেশন ফিরিয়ে আনা হয়েছে। নতুন করে শুরু করতে ল্যাব রিসেট চাপো।', inProgress: 'চলছে', commandsTip: 'টিপ: ↑ ↓ দিয়ে আগের কমান্ড, Tab দিয়ে কীওয়ার্ড পূরণ।'
    }
  };
  const lang = () => (typeof state !== 'undefined' && state.lang === 'en' ? 'en' : 'bn');
  const t = k => T[lang()][k] ?? T.en[k];
  const L = (en, bn) => (lang() === 'en' ? en : bn);
  const h = v => (typeof esc === 'function' ? esc(v) : String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));

  // ---------- addressing helpers ----------
  const ipToInt = ip => ip.split('.').reduce((n, o) => ((n << 8) | Number(o)) >>> 0, 0) >>> 0;
  const intToIp = n => [24, 16, 8, 0].map(s => (n >>> s) & 255).join('.');
  const isIp = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every(o => Number(o) <= 255);
  const maskLen = mask => { const n = ipToInt(mask); let len = 0; while (len < 32 && (n >>> (31 - len)) & 1) len++; return ((n << len) >>> 0) === 0 ? len : -1; };
  const netOf = (ip, mask) => (ipToInt(ip) & ipToInt(mask)) >>> 0;
  const sameNet = (a, b, mask) => netOf(a, mask) === netOf(b, mask);
  // IPv6 helpers (BigInt). Addresses are stored as compressed lowercase strings.
  function parse6(str) {
    str = String(str || '').toLowerCase();
    if (!/^[0-9a-f:]+$/.test(str) || !str.includes(':') || str.split('::').length > 2) return null;
    const [hd, tl] = str.split('::'), hp = hd ? hd.split(':') : [], tp = tl === undefined ? null : (tl ? tl.split(':') : []);
    if (tp === null && hp.length !== 8) return null;
    if (tp !== null && hp.length + tp.length > 7) return null;
    const parts = tp === null ? hp : [...hp, ...Array(8 - hp.length - tp.length).fill('0'), ...tp];
    if (parts.length !== 8 || parts.some(x => !/^[0-9a-f]{1,4}$/.test(x))) return null;
    return parts.reduce((n, x) => (n << 16n) | BigInt(parseInt(x, 16)), 0n);
  }
  function fmt6(n) {
    const parts = []; for (let i = 7; i >= 0; i--) parts.push(Number((n >> BigInt(i * 16)) & 0xffffn).toString(16));
    let best = -1, bl = 0; for (let i = 0; i < 8;) { if (parts[i] === '0') { let j = i; while (j < 8 && parts[j] === '0') j++; if (j - i > bl && j - i >= 2) { best = i; bl = j - i; } i = j; } else i++; }
    return best < 0 ? parts.join(':') : parts.slice(0, best).join(':') + '::' + parts.slice(best + bl).join(':');
  }
  const mask6 = len => (len === 0 ? 0n : (((1n << BigInt(len)) - 1n) << BigInt(128 - len)));
  const net6 = (a, len) => a & mask6(len);
  const isIp6 = s => parse6(s) !== null;
  const pfx6 = s => { const m = /^([0-9a-f:]+)\/(\d{1,3})$/i.exec(String(s)); if (!m) return null; const a = parse6(m[1]), len = Number(m[2]); return a === null || len > 128 ? null : {a, len, addr: fmt6(a)}; };
  const norm6 = s => { const a = parse6(s); return a === null ? '' : fmt6(a); };
  const IF_ALIASES = [['gigabitethernet', ['g', 'gi', 'gig', 'giga', 'gigabit', 'gigabitethernet']], ['fastethernet', ['f', 'fa', 'fast', 'fastethernet']], ['serial', ['s', 'se', 'ser', 'serial']], ['loopback', ['lo', 'loop', 'loopback']], ['port-channel', ['po', 'port', 'port-channel', 'portchannel']]];
  const SHORT = {gigabitethernet: 'g', fastethernet: 'fa', serial: 's', loopback: 'lo', 'port-channel': 'po'};
  const isPrivate = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
  const clone = v => JSON.parse(JSON.stringify(v));
  const merge = (base, extra) => { for (const [k, v] of Object.entries(extra || {})) { if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], v); else base[k] = clone(v); } return base; };
  function ifKey(text) {
    const m = /^([a-z-]+?)-?\s*(\d+(?:\/\d+)*(?:\.\d+)?)$/.exec(String(text).toLowerCase());
    if (!m) return '';
    const hit = IF_ALIASES.find(([, a]) => a.includes(m[1]));
    return hit ? SHORT[hit[0]] + m[2] : '';
  }
  const ifLong = key => key.replace(/^po(?=\d)/, 'Port-channel').replace(/^g(?=\d)/, 'GigabitEthernet').replace(/^fa(?=\d)/, 'FastEthernet').replace(/^s(?=\d)/, 'Serial').replace(/^lo(?=\d)/, 'Loopback');

  // ---------- labs ----------
  const R = (id, x, y, ifaces, pre = {}) => ({id, type: 'router', x, y, ifaces, pre});
  const S = (id, x, y, ports, pre = {}) => ({id, type: 'switch', x, y, ports, pre});
  const P = (id, x, y, ip, mask, gw, opts = {}) => ({id, type: 'pc', x, y, ip, mask, gw, ...opts});
  const HUB = (id, x, y) => ({id, type: 'hub', x, y});
  const twoRouterPre = (r1, r2) => ({
    R1: {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.1.1', mask: '255.255.255.0', up: true}, 'g0/1': {ip: '10.0.0.1', mask: '255.255.255.252', up: true}}, ...r1},
    R2: {hostname: 'R2', interfaces: {'g0/0': {ip: '192.168.2.1', mask: '255.255.255.0', up: true}, 'g0/1': {ip: '10.0.0.2', mask: '255.255.255.252', up: true}}, ...r2}
  });
  const twoRouterDevices = pre => [P('PC1', 70, 150, '192.168.1.10', '255.255.255.0', '192.168.1.1'), R('R1', 230, 150, ['g0/0', 'g0/1'], pre.R1), R('R2', 390, 150, ['g0/0', 'g0/1'], pre.R2), P('PC2', 550, 150, '192.168.2.10', '255.255.255.0', '192.168.2.1')];
  const twoRouterLinks = [['PC1', 'eth0', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 'g0/0', 'PC2', 'eth0']];

  const LABS = [
    {
      id: 'first-link', level: 0, topic: 'intro-cli', title: ['Bring up your first router link', 'প্রথম রাউটার লিংক চালু করো'],
      brief: ['A new router is connected to PC1. Name it, give its LAN interface an address, and bring the interface up so PC1 can reach its gateway.', 'একটি নতুন রাউটার PC1-এর সাথে যুক্ত। রাউটারের নাম দাও, LAN ইন্টারফেসে ঠিকানা দাও এবং ইন্টারফেস চালু করো, যাতে PC1 তার গেটওয়েতে পৌঁছাতে পারে।'],
      devices: [P('PC1', 130, 150, '192.168.1.10', '255.255.255.0', '192.168.1.1'), R('R1', 460, 150, ['g0/0', 'g0/1'], {hostname: 'Router'})],
      links: [['PC1', 'eth0', 'R1', 'g0/0']],
      objectives: [
        {en: 'Name the router R1', bn: 'রাউটারের নাম R1 দাও', hint: 'enable\nconfigure terminal\nhostname R1', check: s => s.cfg.R1.hostname === 'R1'},
        {en: 'Give G0/0 the address 192.168.1.1/24', bn: 'G0/0-এ 192.168.1.1/24 ঠিকানা দাও', hint: 'interface g0/0\nip address 192.168.1.1 255.255.255.0', check: s => { const i = s.cfg.R1.interfaces['g0/0']; return i.ip === '192.168.1.1' && i.mask === '255.255.255.0'; }},
        {en: 'Turn G0/0 on', bn: 'G0/0 চালু করো', hint: 'no shutdown', check: s => s.cfg.R1.interfaces['g0/0'].up},
        {en: 'PC1 can ping its gateway 192.168.1.1', bn: 'PC1 তার গেটওয়ে 192.168.1.1-এ ping করতে পারে', hint: 'Use the Ping test below: PC1 → 192.168.1.1', check: s => s.ping('PC1', '192.168.1.1').ok}
      ]
    },
    {
      id: 'vlans', level: 0, topic: 'vlan-1', title: ['Separate departments with VLANs', 'VLAN দিয়ে বিভাগ আলাদা করো'],
      brief: ['Three PCs share one switch. Sales (PC1, PC2) and HR (PC3) must be isolated: create the VLANs, name them, and assign the access ports.', 'তিনটি PC একটি সুইচে যুক্ত। Sales (PC1, PC2) আর HR (PC3) আলাদা রাখতে হবে: VLAN তৈরি করো, নাম দাও এবং access পোর্ট ঠিক করো।'],
      devices: [S('SW1', 310, 80, ['fa0/1', 'fa0/2', 'fa0/3', 'fa0/4'], {hostname: 'SW1'}), P('PC1', 110, 210, '10.10.10.11', '255.255.255.0', ''), P('PC2', 310, 220, '10.10.10.12', '255.255.255.0', ''), P('PC3', 510, 210, '10.10.10.13', '255.255.255.0', '')],
      links: [['PC1', 'eth0', 'SW1', 'fa0/1'], ['PC2', 'eth0', 'SW1', 'fa0/2'], ['PC3', 'eth0', 'SW1', 'fa0/3']],
      objectives: [
        {en: 'Create VLAN 10 named SALES', bn: 'SALES নামে VLAN 10 তৈরি করো', hint: 'enable\nconf t\nvlan 10\nname SALES', check: s => (s.cfg.SW1.vlans[10] || '').toUpperCase() === 'SALES'},
        {en: 'Create VLAN 20 named HR', bn: 'HR নামে VLAN 20 তৈরি করো', hint: 'vlan 20\nname HR', check: s => (s.cfg.SW1.vlans[20] || '').toUpperCase() === 'HR'},
        {en: 'Put Fa0/1 and Fa0/2 in VLAN 10', bn: 'Fa0/1 আর Fa0/2 VLAN 10-এ দাও', hint: 'interface fa0/1\nswitchport mode access\nswitchport access vlan 10\ninterface fa0/2\nswitchport mode access\nswitchport access vlan 10', check: s => ['fa0/1', 'fa0/2'].every(p => s.cfg.SW1.ports[p].vlan === 10)},
        {en: 'Put Fa0/3 in VLAN 20', bn: 'Fa0/3 VLAN 20-এ দাও', hint: 'interface fa0/3\nswitchport mode access\nswitchport access vlan 20', check: s => s.cfg.SW1.ports['fa0/3'].vlan === 20},
        {en: 'PC1 can ping PC2 (same VLAN)', bn: 'PC1 থেকে PC2-তে ping হয় (একই VLAN)', hint: 'Ping test: PC1 → 10.10.10.12', check: s => s.ping('PC1', '10.10.10.12').ok},
        {en: 'PC1 can no longer reach PC3 (different VLAN)', bn: 'PC1 আর PC3-তে পৌঁছাতে পারে না (আলাদা VLAN)', hint: 'Ping test: PC1 → 10.10.10.13 should now fail', check: s => !s.ping('PC1', '10.10.10.13').ok && s.cfg.SW1.ports['fa0/3'].vlan !== s.cfg.SW1.ports['fa0/1'].vlan}
      ]
    },
    {
      id: 'static', level: 1, topic: 'static-routing', title: ['Connect two LANs with static routes', 'Static route দিয়ে দুটি LAN যুক্ত করো'],
      brief: ['R1 and R2 are addressed and up, but each router only knows its own networks. Add static routes so PC1 and PC2 can talk.', 'R1 আর R2-এর ঠিকানা দেওয়া ও চালু, কিন্তু প্রতিটি রাউটার শুধু নিজের নেটওয়ার্ক চেনে। Static route দাও, যাতে PC1 আর PC2 যোগাযোগ করতে পারে।'],
      devices: twoRouterDevices(twoRouterPre({}, {})), links: twoRouterLinks,
      objectives: [
        {en: 'R1 has a route to 192.168.2.0/24', bn: 'R1-এ 192.168.2.0/24-এর রাউট আছে', hint: 'On R1:\nenable\nconf t\nip route 192.168.2.0 255.255.255.0 10.0.0.2', check: s => s.routeFor('R1', '192.168.2.10')},
        {en: 'R2 has a route to 192.168.1.0/24', bn: 'R2-এ 192.168.1.0/24-এর রাউট আছে', hint: 'On R2:\nenable\nconf t\nip route 192.168.1.0 255.255.255.0 10.0.0.1', check: s => s.routeFor('R2', '192.168.1.10')},
        {en: 'PC1 can ping PC2', bn: 'PC1 থেকে PC2-তে ping হয়', hint: 'Ping test: PC1 → 192.168.2.10. Both directions need a route.', check: s => s.ping('PC1', '192.168.2.10').ok}
      ]
    },
    {
      id: 'ospf', level: 1, topic: 'ospf-1', title: ['Let OSPF find the routes', 'OSPF দিয়ে রাউট খুঁজে দাও'],
      brief: ['Same network, no static routes this time. Run OSPF in area 0 on both routers, stop hellos on the LAN ports, and let the routers learn each other\'s LANs.', 'একই নেটওয়ার্ক, এবার static route নয়। দুই রাউটারে area 0-তে OSPF চালাও, LAN পোর্টে hello বন্ধ করো, আর রাউটারগুলোকে একে অপরের LAN শিখতে দাও।'],
      devices: twoRouterDevices(twoRouterPre({}, {})), links: twoRouterLinks,
      objectives: [
        {en: 'R1 runs OSPF on both of its networks in area 0', bn: 'R1 তার দুই নেটওয়ার্কে area 0-তে OSPF চালায়', hint: 'On R1:\nenable\nconf t\nrouter ospf 1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0', check: s => ['g0/0', 'g0/1'].every(i => s.ospfOn('R1', i))},
        {en: 'R2 runs OSPF on both of its networks in area 0', bn: 'R2 তার দুই নেটওয়ার্কে area 0-তে OSPF চালায়', hint: 'On R2:\nenable\nconf t\nrouter ospf 1\nnetwork 192.168.2.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0', check: s => ['g0/0', 'g0/1'].every(i => s.ospfOn('R2', i))},
        {en: 'Make G0/0 passive on both routers', bn: 'দুই রাউটারে G0/0 passive করো', hint: 'In router ospf 1 on each router:\npassive-interface g0/0', check: s => ['R1', 'R2'].every(r => s.cfg[r].ospf && s.cfg[r].ospf.passive.includes('g0/0'))},
        {en: 'R1 learns 192.168.2.0/24 from OSPF', bn: 'R1 OSPF থেকে 192.168.2.0/24 শেখে', hint: 'Check with: show ip route (look for O)', check: s => s.learned('R1').some(r => r.net === '192.168.2.0')},
        {en: 'PC1 can ping PC2', bn: 'PC1 থেকে PC2-তে ping হয়', hint: 'Ping test: PC1 → 192.168.2.10', check: s => s.ping('PC1', '192.168.2.10').ok}
      ]
    },
    {
      id: 'ssh', level: 1, topic: 'ssh', title: ['Lock down remote access with SSH', 'SSH দিয়ে রিমোট অ্যাক্সেস সুরক্ষিত করো'],
      brief: ['R1 is reachable from PC1. Replace Telnet with SSH: protect privileged mode, create keys and a local user, restrict the VTY lines, and save.', 'PC1 থেকে R1-এ পৌঁছানো যায়। Telnet সরিয়ে SSH দাও: privileged মোড সুরক্ষিত করো, key আর লোকাল ইউজার তৈরি করো, VTY লাইন সীমিত করো, তারপর সেভ করো।'],
      devices: [P('PC1', 130, 150, '192.168.1.10', '255.255.255.0', '192.168.1.1'), R('R1', 460, 150, ['g0/0', 'g0/1'], {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.1.1', mask: '255.255.255.0', up: true}}})],
      links: [['PC1', 'eth0', 'R1', 'g0/0']],
      objectives: [
        {en: 'Set an enable secret', bn: 'enable secret দাও', hint: 'enable\nconf t\nenable secret Cisco123', check: s => Boolean(s.cfg.R1.enableSecret)},
        {en: 'Set the domain name to ccna.lab', bn: 'domain name ccna.lab দাও', hint: 'ip domain-name ccna.lab', check: s => s.cfg.R1.domain === 'ccna.lab'},
        {en: 'Generate RSA keys of at least 1024 bits', bn: 'কমপক্ষে 1024 বিটের RSA key তৈরি করো', hint: 'crypto key generate rsa modulus 2048', check: s => s.cfg.R1.rsa >= 1024},
        {en: 'Create local user admin with a secret', bn: 'secret সহ লোকাল ইউজার admin তৈরি করো', hint: 'username admin secret Str0ngPass', check: s => Boolean(s.cfg.R1.users.admin)},
        {en: 'VTY lines accept only SSH and use local login', bn: 'VTY লাইন শুধু SSH নেয় এবং local login ব্যবহার করে', hint: 'line vty 0 4\ntransport input ssh\nlogin local', check: s => s.cfg.R1.vty.transport === 'ssh' && s.cfg.R1.vty.loginLocal},
        {en: 'Save the configuration', bn: 'কনফিগারেশন সেভ করো', hint: 'end\ncopy running-config startup-config', check: s => s.cfg.R1.saved}
      ]
    },
    {
      id: 'dhcp', level: 1, topic: 'dhcp', pingTo: '192.168.10.1', height: 345,
      title: ['Hand out addresses with DHCP', 'DHCP দিয়ে ঠিকানা বিতরণ করো'],
      brief: ['PC1 and PC2 are set to get their address automatically, but nothing answers yet. Turn R1 into a DHCP server: keep the first ten addresses for devices, create a pool, and give clients a gateway and DNS server.', 'PC1 আর PC2 স্বয়ংক্রিয়ভাবে ঠিকানা নেবে, কিন্তু এখনো কেউ সাড়া দিচ্ছে না। R1-কে DHCP সার্ভার বানাও: প্রথম দশটি ঠিকানা ডিভাইসের জন্য রাখো, pool তৈরি করো, আর client-দের গেটওয়ে ও DNS সার্ভার দাও।'],
      devices: [R('R1', 310, 45, ['g0/0', 'g0/1'], {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.10.1', mask: '255.255.255.0', up: true}}}), S('SW1', 310, 168, ['fa0/1', 'fa0/2', 'g0/1'], {hostname: 'SW1'}), P('PC1', 140, 282, '', '', '', {dhcp: true}), P('PC2', 480, 282, '', '', '', {dhcp: true})],
      links: [['R1', 'g0/0', 'SW1', 'g0/1'], ['PC1', 'eth0', 'SW1', 'fa0/1'], ['PC2', 'eth0', 'SW1', 'fa0/2']],
      objectives: [
        {en: 'Exclude 192.168.10.1–192.168.10.10 from DHCP', bn: 'DHCP থেকে 192.168.10.1–192.168.10.10 বাদ দাও', hint: 'On R1:\nenable\nconf t\nip dhcp excluded-address 192.168.10.1 192.168.10.10', check: s => { const ex = s.cfg.R1.dhcp.excluded; for (let n = 1; n <= 10; n++) if (!ex.some(([a, b]) => n >= Number(a.split('.')[3]) && n <= Number((b || a).split('.')[3]) && a.startsWith('192.168.10.'))) return false; return true; }},
        {en: 'Create a pool for 192.168.10.0/24', bn: '192.168.10.0/24-এর জন্য pool তৈরি করো', hint: 'ip dhcp pool LAN\nnetwork 192.168.10.0 255.255.255.0', check: s => Object.values(s.cfg.R1.dhcp.pools).some(p => p.net === '192.168.10.0' && p.mask === '255.255.255.0')},
        {en: 'Give clients gateway 192.168.10.1 and DNS 8.8.8.8', bn: 'client-দের গেটওয়ে 192.168.10.1 আর DNS 8.8.8.8 দাও', hint: 'default-router 192.168.10.1\ndns-server 8.8.8.8', check: s => Object.values(s.cfg.R1.dhcp.pools).some(p => p.net === '192.168.10.0' && p.gw === '192.168.10.1' && p.dns === '8.8.8.8')},
        {en: 'PC1 gets an address from DHCP', bn: 'PC1 DHCP থেকে ঠিকানা পায়', hint: 'Open PC1\'s console:\nipconfig /renew', check: s => Boolean(s.cfg.PC1.ip) && Object.values(s.cfg.R1.dhcp.bindings).includes('PC1')},
        {en: 'PC2 gets an address from DHCP', bn: 'PC2 DHCP থেকে ঠিকানা পায়', hint: 'Open PC2\'s console:\nipconfig /renew', check: s => Boolean(s.cfg.PC2.ip) && Object.values(s.cfg.R1.dhcp.bindings).includes('PC2')},
        {en: 'PC1 can ping PC2', bn: 'PC1 থেকে PC2-তে ping হয়', hint: 'Find PC2\'s address with ipconfig on PC2, then use the Ping test: PC1 → that address', check: s => Boolean(s.cfg.PC2.ip) && s.ping('PC1', s.cfg.PC2.ip).ok}
      ]
    },
    {
      id: 'acl', level: 1, topic: 'standard-acl', pingTo: '192.168.2.100',
      title: ['Block one host with a standard ACL', 'Standard ACL দিয়ে একটি host আটকাও'],
      brief: ['PC2 must not reach the server SRV, but PC1 and everyone else must. Write standard access list 10 and apply it in the right place: standard ACLs only check the source, so put them close to the destination.', 'PC2 সার্ভার SRV-তে পৌঁছাতে পারবে না, কিন্তু PC1 আর বাকি সবাই পারবে। Standard access list 10 লেখো এবং সঠিক জায়গায় লাগাও: standard ACL শুধু source দেখে, তাই গন্তব্যের কাছে লাগাতে হয়।'],
      devices: [P('PC1', 70, 85, '192.168.1.10', '255.255.255.0', '192.168.1.1'), P('PC2', 70, 215, '192.168.1.20', '255.255.255.0', '192.168.1.1'), S('SW1', 200, 150, ['fa0/1', 'fa0/2', 'g0/1'], {hostname: 'SW1'}), R('R1', 370, 150, ['g0/0', 'g0/1'], {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.1.1', mask: '255.255.255.0', up: true}, 'g0/1': {ip: '192.168.2.1', mask: '255.255.255.0', up: true}}}), P('SRV', 550, 150, '192.168.2.100', '255.255.255.0', '192.168.2.1')],
      links: [['PC1', 'eth0', 'SW1', 'fa0/1'], ['PC2', 'eth0', 'SW1', 'fa0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'SRV', 'eth0']],
      objectives: [
        {en: 'ACL 10 denies host 192.168.1.20', bn: 'ACL 10 host 192.168.1.20-কে deny করে', hint: 'On R1:\nenable\nconf t\naccess-list 10 deny host 192.168.1.20', check: s => Boolean(s.cfg.R1.acls[10]) && !s.aclPermits('R1', 10, '192.168.1.20')},
        {en: 'ACL 10 still permits everyone else', bn: 'ACL 10 বাকি সবাইকে অনুমতি দেয়', hint: 'Every ACL ends with an invisible "deny any", so add:\naccess-list 10 permit any', check: s => Boolean(s.cfg.R1.acls[10]) && s.aclPermits('R1', 10, '192.168.1.10') && s.aclPermits('R1', 10, '172.16.5.5')},
        {en: 'Apply ACL 10 outbound on G0/1, next to the server', bn: 'সার্ভারের পাশে G0/1-এ ACL 10 outbound লাগাও', hint: 'interface g0/1\nip access-group 10 out', check: s => s.cfg.R1.interfaces['g0/1'].aclOut === 10},
        {en: 'PC2 can no longer reach SRV', bn: 'PC2 আর SRV-তে পৌঁছাতে পারে না', hint: 'Ping test: PC2 → 192.168.2.100 should now fail', check: s => s.cfg.R1.interfaces['g0/1'].aclOut != null && !s.ping('PC2', '192.168.2.100').ok && s.ping('PC2', '192.168.1.1').ok},
        {en: 'PC1 can still reach SRV', bn: 'PC1 এখনো SRV-তে পৌঁছাতে পারে', hint: 'Ping test: PC1 → 192.168.2.100', check: s => s.ping('PC1', '192.168.2.100').ok}
      ]
    },
    {
      id: 'nat', level: 2, topic: 'nat-dynamic', pingTo: '198.51.100.10', privateTip: true,
      title: ['Share one public address with PAT', 'PAT দিয়ে একটি public ঠিকানা ভাগ করো'],
      brief: ['PC1 uses a private address and must reach the web server WEB on the internet. Give R1 a default route to the ISP and configure NAT overload (PAT) so inside hosts share G0/1\'s public address. Don\'t add routes on the ISP router: the internet never routes private addresses.', 'PC1 private ঠিকানা ব্যবহার করে এবং ইন্টারনেটের WEB সার্ভারে পৌঁছাতে হবে। R1-এ ISP-এর দিকে default route দাও এবং NAT overload (PAT) কনফিগার করো, যাতে ভেতরের host-রা G0/1-এর public ঠিকানা ভাগ করে নেয়। ISP রাউটারে রাউট যোগ কোরো না: ইন্টারনেট কখনো private ঠিকানা রাউট করে না।'],
      devices: [P('PC1', 60, 150, '192.168.1.10', '255.255.255.0', '192.168.1.1'), R('R1', 215, 150, ['g0/0', 'g0/1'], {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.1.1', mask: '255.255.255.0', up: true}, 'g0/1': {ip: '203.0.113.1', mask: '255.255.255.252', up: true}}}), R('ISP', 400, 150, ['g0/0', 'g0/1'], {hostname: 'ISP', interfaces: {'g0/0': {ip: '203.0.113.2', mask: '255.255.255.252', up: true}, 'g0/1': {ip: '198.51.100.1', mask: '255.255.255.0', up: true}}}), P('WEB', 560, 150, '198.51.100.10', '255.255.255.0', '198.51.100.1')],
      links: [['PC1', 'eth0', 'R1', 'g0/0'], ['R1', 'g0/1', 'ISP', 'g0/0'], ['ISP', 'g0/1', 'WEB', 'eth0']],
      objectives: [
        {en: 'R1 has a default route to the ISP', bn: 'R1-এ ISP-এর দিকে default route আছে', hint: 'On R1:\nenable\nconf t\nip route 0.0.0.0 0.0.0.0 203.0.113.2', check: s => { const r = s.lookup('R1', '8.8.8.8'); return Boolean(r && r.kind === 'S'); }},
        {en: 'G0/0 is NAT inside and G0/1 is NAT outside', bn: 'G0/0 NAT inside আর G0/1 NAT outside', hint: 'interface g0/0\nip nat inside\ninterface g0/1\nip nat outside', check: s => s.cfg.R1.interfaces['g0/0'].nat === 'inside' && s.cfg.R1.interfaces['g0/1'].nat === 'outside'},
        {en: 'ACL 1 matches the inside network 192.168.1.0/24', bn: 'ACL 1 ভেতরের নেটওয়ার্ক 192.168.1.0/24 মেলায়', hint: 'exit\naccess-list 1 permit 192.168.1.0 0.0.0.255', check: s => Boolean(s.cfg.R1.acls[1]) && s.aclPermits('R1', 1, '192.168.1.10') && s.aclPermits('R1', 1, '192.168.1.200')},
        {en: 'Translate ACL 1 to G0/1\'s address with overload', bn: 'ACL 1-কে overload সহ G0/1-এর ঠিকানায় অনুবাদ করো', hint: 'ip nat inside source list 1 interface g0/1 overload', check: s => Boolean(s.cfg.R1.nat && s.cfg.R1.nat.iface === 'g0/1' && s.cfg.R1.nat.overload && s.cfg.R1.acls[s.cfg.R1.nat.list] && s.aclPermits('R1', s.cfg.R1.nat.list, '192.168.1.10'))},
        {en: 'PC1 can ping WEB 198.51.100.10 (and the ISP still has no private routes)', bn: 'PC1 থেকে WEB 198.51.100.10-এ ping হয় (ISP-তে কোনো private রাউট ছাড়াই)', hint: 'Ping test: PC1 → 198.51.100.10, then on R1: show ip nat translations', check: s => !s.routeFor('ISP', '192.168.1.10') && s.ping('PC1', '198.51.100.10').ok}
      ]
    },
    {
      id: 'etherchannel', level: 2, topic: 'etherchannel', pingTo: '10.1.10.12', height: 300,
      title: ['Bundle links with EtherChannel and trunk them', 'EtherChannel দিয়ে লিংক জোড়া লাগাও ও trunk করো'],
      brief: ['SW1 and SW2 are joined by two cables. PC1 and PC2 are both in VLAN 10 but on different switches, so they can\'t talk yet. Bundle the two links into one LACP EtherChannel and make it a trunk.', 'SW1 আর SW2 দুটি কেবলে যুক্ত। PC1 আর PC2 দুজনেই VLAN 10-এ কিন্তু আলাদা সুইচে, তাই এখনো কথা বলতে পারে না। দুটি লিংক একটি LACP EtherChannel-এ জোড়া লাগাও এবং সেটাকে trunk বানাও।'],
      devices: [S('SW1', 160, 105, ['fa0/1', 'g0/1', 'g0/2'], {hostname: 'SW1', vlans: {10: 'STAFF'}, ports: {'fa0/1': {mode: 'access', vlan: 10}}}), S('SW2', 460, 105, ['fa0/1', 'g0/1', 'g0/2'], {hostname: 'SW2', vlans: {10: 'STAFF'}, ports: {'fa0/1': {mode: 'access', vlan: 10}}}), P('PC1', 160, 235, '10.1.10.11', '255.255.255.0', ''), P('PC2', 460, 235, '10.1.10.12', '255.255.255.0', '')],
      links: [['SW1', 'g0/1', 'SW2', 'g0/1'], ['SW1', 'g0/2', 'SW2', 'g0/2'], ['PC1', 'eth0', 'SW1', 'fa0/1'], ['PC2', 'eth0', 'SW2', 'fa0/1']],
      objectives: [
        {en: 'SW1: put G0/1 and G0/2 in channel-group 1 with LACP active', bn: 'SW1: G0/1 আর G0/2 LACP active দিয়ে channel-group 1-এ দাও', hint: 'On SW1:\nenable\nconf t\ninterface range g0/1 - 2\nchannel-group 1 mode active', check: s => ['g0/1', 'g0/2'].every(p => { const c = s.cfg.SW1.ports[p].channel; return c && c.group === 1 && c.mode === 'active'; })},
        {en: 'SW2: put G0/1 and G0/2 in channel-group 1 with LACP', bn: 'SW2: G0/1 আর G0/2 LACP দিয়ে channel-group 1-এ দাও', hint: 'On SW2:\nenable\nconf t\ninterface range g0/1 - 2\nchannel-group 1 mode active\n(passive also works when the other side is active)', check: s => ['g0/1', 'g0/2'].every(p => { const c = s.cfg.SW2.ports[p].channel; return c && c.group === 1 && ['active', 'passive'].includes(c.mode); })},
        {en: 'The EtherChannel is bundled', bn: 'EtherChannel জোড়া লেগেছে', hint: 'Check: show etherchannel summary (look for Po1(SU) and (P) on both ports)', check: s => ['g0/1', 'g0/2'].every(p => s.bundled('SW1', p) && s.bundled('SW2', p))},
        {en: 'Port-channel 1 is a trunk on both switches', bn: 'দুই সুইচে Port-channel 1 trunk', hint: 'On each switch:\ninterface port-channel 1\nswitchport mode trunk\nCheck: show interfaces trunk', check: s => ['SW1', 'SW2'].every(w => s.bundled(w, 'g0/1') && s.eff(w, 'g0/1').mode === 'trunk')},
        {en: 'PC1 can ping PC2 across the trunk', bn: 'trunk পেরিয়ে PC1 থেকে PC2-তে ping হয়', hint: 'Ping test: PC1 → 10.1.10.12', check: s => s.ping('PC1', '10.1.10.12').ok}
      ]
    },
    {
      id: 'intervlan', level: 1, topic: 'vlan-3', pingTo: '192.168.20.10', height: 345,
      title: ['Route between VLANs with router-on-a-stick', 'Router-on-a-stick দিয়ে VLAN-এর মধ্যে রাউট করো'],
      brief: ['PC1 is in VLAN 10 and PC2 is in VLAN 20, so they need a router to talk. R1 has one cable to SW1: split it into one subinterface per VLAN with 802.1Q tags, and make the switch side a trunk.', 'PC1 VLAN 10-এ আর PC2 VLAN 20-এ, তাই কথা বলতে রাউটার লাগবে। R1-এর SW1-এ একটিই কেবল: প্রতিটি VLAN-এর জন্য 802.1Q tag সহ একটি করে subinterface বানাও, আর সুইচের দিকটা trunk করো।'],
      devices: [R('R1', 310, 45, ['g0/0', 'g0/1'], {hostname: 'R1'}), S('SW1', 310, 168, ['fa0/1', 'fa0/2', 'g0/1'], {hostname: 'SW1', vlans: {10: 'SALES', 20: 'HR'}, ports: {'fa0/1': {mode: 'access', vlan: 10}, 'fa0/2': {mode: 'access', vlan: 20}}}), P('PC1', 140, 282, '192.168.10.10', '255.255.255.0', '192.168.10.1'), P('PC2', 480, 282, '192.168.20.10', '255.255.255.0', '192.168.20.1')],
      links: [['R1', 'g0/0', 'SW1', 'g0/1'], ['PC1', 'eth0', 'SW1', 'fa0/1'], ['PC2', 'eth0', 'SW1', 'fa0/2']],
      objectives: [
        {en: 'Turn on R1 G0/0, the physical link to SW1', bn: 'SW1-এর দিকের ফিজিক্যাল লিংক R1 G0/0 চালু করো', hint: 'On R1:\nenable\nconf t\ninterface g0/0\nno shutdown', check: s => s.cfg.R1.interfaces['g0/0'].up},
        {en: 'Subinterface for VLAN 10 with 192.168.10.1/24', bn: 'VLAN 10-এর subinterface, ঠিকানা 192.168.10.1/24', hint: 'interface g0/0.10\nencapsulation dot1q 10\nip address 192.168.10.1 255.255.255.0', check: s => Object.values(s.cfg.R1.interfaces).some(i => i.parent === 'g0/0' && i.vlan === 10 && i.ip === '192.168.10.1' && i.mask === '255.255.255.0')},
        {en: 'Subinterface for VLAN 20 with 192.168.20.1/24', bn: 'VLAN 20-এর subinterface, ঠিকানা 192.168.20.1/24', hint: 'interface g0/0.20\nencapsulation dot1q 20\nip address 192.168.20.1 255.255.255.0', check: s => Object.values(s.cfg.R1.interfaces).some(i => i.parent === 'g0/0' && i.vlan === 20 && i.ip === '192.168.20.1' && i.mask === '255.255.255.0')},
        {en: 'Make SW1 G0/1 (towards R1) a trunk', bn: 'SW1 G0/1 (R1-এর দিকে) trunk করো', hint: 'On SW1:\nenable\nconf t\ninterface g0/1\nswitchport mode trunk', check: s => s.cfg.SW1.ports['g0/1'].mode === 'trunk'},
        {en: 'PC1 (VLAN 10) can ping PC2 (VLAN 20)', bn: 'PC1 (VLAN 10) থেকে PC2 (VLAN 20)-তে ping হয়', hint: 'Ping test: PC1 → 192.168.20.10', check: s => s.ping('PC1', '192.168.20.10').ok}
      ]
    },
    {
      id: 'stp', level: 1, topic: 'stp-1', stp: true, noPing: true,
      title: ['Choose the spanning-tree root bridge', 'Spanning-tree root bridge বেছে নাও'],
      brief: ['Three switches form a loop, so spanning tree blocks one port. Right now the access switch SW3 is the root, only because it has the lowest MAC address. Make the core switch SW1 the root and SW2 the backup, see which port ends up blocked, then move to Rapid PVST+.', 'তিনটি সুইচ একটি loop তৈরি করেছে, তাই spanning tree একটি পোর্ট block করে। এখন access সুইচ SW3 root, শুধু এর MAC ঠিকানা সবচেয়ে ছোট বলে। core সুইচ SW1-কে root আর SW2-কে backup বানাও, কোন পোর্ট block হয় দেখো, তারপর Rapid PVST+-এ যাও।'],
      devices: [S('SW1', 130, 75, ['g0/1', 'g0/2'], {hostname: 'SW1', mac: '0019.e8a1.3c00'}), S('SW2', 490, 75, ['g0/1', 'g0/2'], {hostname: 'SW2', mac: '0019.e8a1.5d00'}), S('SW3', 310, 225, ['g0/1', 'g0/2'], {hostname: 'SW3', mac: '0019.e8a1.0a00'})],
      links: [['SW1', 'g0/1', 'SW2', 'g0/1'], ['SW1', 'g0/2', 'SW3', 'g0/1'], ['SW2', 'g0/2', 'SW3', 'g0/2']],
      objectives: [
        {en: 'See who is root now: run "show spanning-tree" on any switch', bn: 'এখন কে root দেখো: যেকোনো সুইচে "show spanning-tree" চালাও', hint: 'On SW1:\nenable\nshow spanning-tree\nRoot ID shows the root\'s address. SW3 has the lowest MAC, so it won the election.', check: s => ['SW1', 'SW2', 'SW3'].some(w => s.cfg[w].stpSeen)},
        {en: 'Make SW1 the root bridge for VLAN 1', bn: 'SW1-কে VLAN 1-এর root bridge বানাও', hint: 'On SW1:\nconf t\nspanning-tree vlan 1 root primary', check: s => s.stp(1).root === 'SW1'},
        {en: 'Make SW2 the backup (secondary) root', bn: 'SW2-কে backup (secondary) root বানাও', hint: 'On SW2:\nenable\nconf t\nspanning-tree vlan 1 root secondary', check: s => { const t = s.stp(1); const a = t.bid('SW2'), b = t.bid('SW3'); return t.root === 'SW1' && (a.prio < b.prio || (a.prio === b.prio && a.mac < b.mac)); }},
        {en: 'Check SW3: its G0/2 is now the blocked (Altn BLK) port', bn: 'SW3 দেখো: এর G0/2 এখন blocked (Altn BLK) পোর্ট', hint: 'On SW3:\nenable\nshow spanning-tree\nThe port with role Altn and state BLK stops the loop.', check: s => { const t = s.stp(1); return s.cfg.SW3.stpSeenRoot === 'SW1' && t.root === 'SW1' && t.ports.SW3['g0/2'] && t.ports.SW3['g0/2'].state === 'BLK'; }},
        {en: 'Run Rapid PVST+ on all three switches', bn: 'তিনটি সুইচেই Rapid PVST+ চালাও', hint: 'On each switch:\nconf t\nspanning-tree mode rapid-pvst', check: s => ['SW1', 'SW2', 'SW3'].every(w => s.cfg[w].stp.mode === 'rapid-pvst')}
      ]
    },
    {
      id: 'ipv6', level: 1, topic: 'ipv6-3', pingTo: '2001:db8:2::10', v6: true,
      title: ['Address and route IPv6', 'IPv6 ঠিকানা দাও ও রাউট করো'],
      brief: ['R2 is already running IPv6. Bring R1 up to match: turn on IPv6 routing, give both interfaces their IPv6 addresses, and add a static route to PC2\'s network so PC1 and PC2 can talk over IPv6.', 'R2-তে IPv6 আগে থেকেই চলছে। R1-কেও তৈরি করো: IPv6 রাউটিং চালু করো, দুই ইন্টারফেসে IPv6 ঠিকানা দাও, আর PC2-এর নেটওয়ার্কে static route দাও, যাতে PC1 আর PC2 IPv6-এ কথা বলতে পারে।'],
      devices: [P('PC1', 80, 75, '', '', '', {ip6: '2001:db8:1::10', gw6: '2001:db8:1::1'}), R('R1', 195, 185, ['g0/0', 'g0/1'], {hostname: 'R1', interfaces: {'g0/0': {up: true}, 'g0/1': {up: true}}}), R('R2', 425, 185, ['g0/0', 'g0/1'], {hostname: 'R2', v6routing: true, interfaces: {'g0/0': {up: true, ip6: [{addr: '2001:db8:2::1', len: 64}]}, 'g0/1': {up: true, ip6: [{addr: '2001:db8:12::2', len: 64}]}}, routes6: [{net: '2001:db8:1::', len: 64, nh: '2001:db8:12::1'}]}), P('PC2', 540, 75, '', '', '', {ip6: '2001:db8:2::10', gw6: '2001:db8:2::1'})],
      links: twoRouterLinks,
      objectives: [
        {en: 'Turn on IPv6 routing on R1', bn: 'R1-এ IPv6 রাউটিং চালু করো', hint: 'On R1:\nenable\nconf t\nipv6 unicast-routing', check: s => s.cfg.R1.v6routing},
        {en: 'Give R1 G0/0 the address 2001:db8:1::1/64', bn: 'R1 G0/0-এ 2001:db8:1::1/64 ঠিকানা দাও', hint: 'interface g0/0\nipv6 address 2001:db8:1::1/64', check: s => (s.cfg.R1.interfaces['g0/0'].ip6 || []).some(x => x.addr === '2001:db8:1::1' && x.len === 64)},
        {en: 'Give R1 G0/1 the address 2001:db8:12::1/64', bn: 'R1 G0/1-এ 2001:db8:12::1/64 ঠিকানা দাও', hint: 'interface g0/1\nipv6 address 2001:db8:12::1/64', check: s => (s.cfg.R1.interfaces['g0/1'].ip6 || []).some(x => x.addr === '2001:db8:12::1' && x.len === 64)},
        {en: 'PC1 can ping its gateway 2001:db8:1::1', bn: 'PC1 তার গেটওয়ে 2001:db8:1::1-এ ping করতে পারে', hint: 'Ping test: PC1 → 2001:db8:1::1', check: s => s.ping('PC1', '2001:db8:1::1').ok},
        {en: 'R1 has a static route to 2001:db8:2::/64', bn: 'R1-এ 2001:db8:2::/64-এর static route আছে', hint: 'exit\nipv6 route 2001:db8:2::/64 2001:db8:12::2', check: s => { const r = s.lookup6('R1', '2001:db8:2::10'); return Boolean(r && r.kind === 'S'); }},
        {en: 'PC1 can ping PC2 at 2001:db8:2::10', bn: 'PC1 থেকে PC2 (2001:db8:2::10)-তে ping হয়', hint: 'Ping test: PC1 → 2001:db8:2::10', check: s => s.ping('PC1', '2001:db8:2::10').ok}
      ]
    },
    {
      id: 'port-security', level: 1, topic: 'port-security', pingTo: '192.168.1.1', height: 365,
      title: ['Lock a desk port with port security', 'Port security দিয়ে ডেস্কের পোর্ট সুরক্ষিত করো'],
      brief: ['A desk port (Fa0/1) connects through a small hub. Secure it so only PC1 can use it: if another device (ROGUE) sends traffic, the port must shut itself down. Then recover the port.', 'একটি ডেস্কের পোর্ট (Fa0/1) একটি ছোট hub দিয়ে যুক্ত। এমনভাবে সুরক্ষিত করো যাতে শুধু PC1 এটি ব্যবহার করতে পারে: অন্য কোনো ডিভাইস (ROGUE) ট্রাফিক পাঠালে পোর্ট নিজেই বন্ধ হয়ে যাবে। তারপর পোর্টটি আবার চালু করো।'],
      devices: [R('R1', 310, 45, ['g0/0', 'g0/1'], {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.1.1', mask: '255.255.255.0', up: true}}}), S('SW1', 310, 150, ['fa0/1', 'g0/1'], {hostname: 'SW1'}), HUB('HUB', 310, 235), P('PC1', 160, 300, '192.168.1.10', '255.255.255.0', '192.168.1.1'), P('ROGUE', 460, 300, '192.168.1.66', '255.255.255.0', '192.168.1.1')],
      links: [['R1', 'g0/0', 'SW1', 'g0/1'], ['SW1', 'fa0/1', 'HUB', 'p0'], ['PC1', 'eth0', 'HUB', 'p1'], ['ROGUE', 'eth0', 'HUB', 'p2']],
      objectives: [
        {en: 'Make Fa0/1 an access port and turn on port security', bn: 'Fa0/1-কে access পোর্ট করো এবং port security চালু করো', hint: 'On SW1:\nenable\nconf t\ninterface fa0/1\nswitchport mode access\nswitchport port-security', check: s => { const p = s.cfg.SW1.ports['fa0/1']; return p.mode === 'access' && Boolean(p.ps && p.ps.on); }},
        {en: 'Allow one MAC address and learn it as sticky', bn: 'একটি MAC ঠিকানা অনুমতি দাও এবং sticky হিসেবে শেখো', hint: 'switchport port-security maximum 1\nswitchport port-security mac-address sticky', check: s => { const ps = s.cfg.SW1.ports['fa0/1'].ps; return Boolean(ps && ps.on && ps.max === 1 && ps.stickyOn); }},
        {en: 'SW1 learns PC1\'s MAC on Fa0/1 (ping from PC1 first)', bn: 'SW1 Fa0/1-এ PC1-এর MAC শেখে (আগে PC1 থেকে ping করো)', hint: 'Ping test: PC1 → 192.168.1.1\nThen on SW1: show port-security interface fa0/1\n(If ROGUE was learned first: clear port-security sticky)', check: s => { const ps = s.cfg.SW1.ports['fa0/1'].ps; return Boolean(ps && ps.on && ps.sticky.includes(s.macOf('PC1'))); }},
        {en: 'ROGUE is caught: its traffic shuts Fa0/1 down (err-disabled)', bn: 'ROGUE ধরা পড়ে: এর ট্রাফিকে Fa0/1 বন্ধ হয় (err-disabled)', hint: 'Ping test: ROGUE → 192.168.1.1\nWatch SW1\'s console, then run: show interfaces status', check: s => { const ps = s.cfg.SW1.ports['fa0/1'].ps; return Boolean(ps && ps.mode === 'shutdown' && ps.violations > 0 && ps.sticky.includes(s.macOf('PC1'))); }},
        {en: 'Recover Fa0/1 and confirm PC1 works again', bn: 'Fa0/1 আবার চালু করো এবং PC1 কাজ করছে নিশ্চিত করো', hint: 'In real life, unplug ROGUE first. Then on SW1:\ninterface fa0/1\nshutdown\nno shutdown\nThen Ping test: PC1 → 192.168.1.1', check: s => { const p = s.cfg.SW1.ports['fa0/1']; return Boolean(p.ps && p.ps.violations > 0 && !p.errdis && !p.shut && s.ping('PC1', '192.168.1.1', {dry: true}).ok); }}
      ]
    },
    {
      id: 'fix-lan', level: 1, topic: 'switch-interfaces', kind: 'fix', pingTo: '192.168.1.1', height: 355,
      title: ['Troubleshoot: nobody can reach the gateway', 'সমস্যা সমাধান: কেউ গেটওয়েতে পৌঁছাতে পারছে না'],
      brief: ['Users on this LAN report that nothing works. There are three separate faults on R1 and SW1. The PCs are configured correctly. Use show commands to find each fault, then fix it.', 'এই LAN-এর ব্যবহারকারীরা বলছে কিছুই কাজ করছে না। R1 আর SW1-এ তিনটি আলাদা ত্রুটি আছে। PC-গুলোর কনফিগারেশন ঠিক আছে। show কমান্ড দিয়ে প্রতিটি ত্রুটি খুঁজে বের করো, তারপর ঠিক করো।'],
      devices: [R('R1', 310, 45, ['g0/0', 'g0/1'], {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.1.1', mask: '255.255.255.128', up: false}}}), S('SW1', 310, 168, ['fa0/1', 'fa0/2', 'fa0/3', 'g0/1'], {hostname: 'SW1', ports: {'fa0/1': {mode: 'access'}, 'fa0/2': {mode: 'access', vlan: 99}, 'fa0/3': {mode: 'access'}}}), P('PC1', 110, 282, '192.168.1.10', '255.255.255.0', '192.168.1.1'), P('PC2', 310, 292, '192.168.1.20', '255.255.255.0', '192.168.1.1'), P('PC3', 510, 282, '192.168.1.200', '255.255.255.0', '192.168.1.1')],
      links: [['R1', 'g0/0', 'SW1', 'g0/1'], ['PC1', 'eth0', 'SW1', 'fa0/1'], ['PC2', 'eth0', 'SW1', 'fa0/2'], ['PC3', 'eth0', 'SW1', 'fa0/3']],
      objectives: [
        {en: 'PC1 can ping its gateway 192.168.1.1', bn: 'PC1 তার গেটওয়ে 192.168.1.1-এ ping করতে পারে', diag: ['Start at the gateway. On R1 run "show ip interface brief". What is the status of G0/0?', 'গেটওয়ে থেকে শুরু করো। R1-এ "show ip interface brief" চালাও। G0/0-এর status কী?'], hint: 'On R1:\nenable\nconf t\ninterface g0/0\nno shutdown', check: s => s.ping('PC1', '192.168.1.1').ok},
        {en: 'PC2 can ping its gateway', bn: 'PC2 তার গেটওয়েতে ping করতে পারে', diag: ['PC1 works but PC2 does not, so look at PC2\'s switch port. On SW1 run "show vlan brief". Which VLAN is Fa0/2 in, and does it exist?', 'PC1 কাজ করে কিন্তু PC2 করে না, তাই PC2-এর সুইচ পোর্ট দেখো। SW1-এ "show vlan brief" চালাও। Fa0/2 কোন VLAN-এ, আর সেই VLAN কি আছে?'], hint: 'On SW1:\nenable\nconf t\ninterface fa0/2\nswitchport access vlan 1', check: s => s.ping('PC2', '192.168.1.1').ok},
        {en: 'PC3 can ping its gateway', bn: 'PC3 তার গেটওয়েতে ping করতে পারে', diag: ['PC3\'s request reaches R1 but the reply never comes back. Compare R1\'s subnet mask on G0/0 ("show running-config") with PC3\'s ("ipconfig" on PC3). Is 192.168.1.200 inside R1\'s subnet?', 'PC3-এর অনুরোধ R1-এ পৌঁছায় কিন্তু উত্তর ফেরে না। R1-এর G0/0-এর subnet mask ("show running-config") আর PC3-এর mask ("ipconfig") মিলিয়ে দেখো। 192.168.1.200 কি R1-এর subnet-এর ভেতরে?'], hint: 'On R1:\ninterface g0/0\nip address 192.168.1.1 255.255.255.0', check: s => s.ping('PC3', '192.168.1.1').ok}
      ]
    },
    {
      id: 'fix-routing', level: 2, topic: 'static-routing', kind: 'fix', pingTo: '192.168.2.10',
      title: ['Troubleshoot: the two offices can\'t talk', 'সমস্যা সমাধান: দুই অফিস যোগাযোগ করতে পারছে না'],
      brief: ['PC1 and PC2 used to reach each other through static routes. After a change last night, they can\'t. Find the two faults on R1 and R2 and fix them. The PCs and LAN interfaces are correct.', 'PC1 আর PC2 আগে static route দিয়ে যোগাযোগ করত। গতকাল রাতের এক পরিবর্তনের পর আর পারছে না। R1 আর R2-এর দুটি ত্রুটি খুঁজে ঠিক করো। PC আর LAN ইন্টারফেস ঠিক আছে।'],
      devices: twoRouterDevices({R1: {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.1.1', mask: '255.255.255.0', up: true}, 'g0/1': {ip: '10.0.0.1', mask: '255.255.255.252', up: true}}, routes: [{net: '192.168.2.0', mask: '255.255.255.0', nh: '10.0.0.3'}]}, R2: {hostname: 'R2', interfaces: {'g0/0': {ip: '192.168.2.1', mask: '255.255.255.0', up: true}, 'g0/1': {ip: '10.0.0.6', mask: '255.255.255.252', up: true}}, routes: [{net: '192.168.1.0', mask: '255.255.255.0', nh: '10.0.0.1'}]}}),
      links: twoRouterLinks,
      objectives: [
        {en: 'R1 and R2 can ping each other across the 10.0.0.0/30 link', bn: '10.0.0.0/30 লিংক দিয়ে R1 আর R2 একে অপরকে ping করতে পারে', diag: ['On R2 run "show ip interface brief". Is G0/1\'s address in the same /30 subnet as R1\'s 10.0.0.1? (10.0.0.0/30 holds only .1 and .2.)', 'R2-এ "show ip interface brief" চালাও। G0/1-এর ঠিকানা কি R1-এর 10.0.0.1-এর একই /30 subnet-এ? (10.0.0.0/30-এ শুধু .1 আর .2 থাকে।)'], hint: 'On R2:\nenable\nconf t\ninterface g0/1\nip address 10.0.0.2 255.255.255.252', check: s => s.ping('R1', '10.0.0.2').ok},
        {en: 'R1\'s route to 192.168.2.0/24 points at a real next hop', bn: 'R1-এর 192.168.2.0/24 রাউট একটি আসল next hop দেখায়', diag: ['On R1 run "show ip route". Which next hop does the 192.168.2.0/24 route use? Does any device have that address?', 'R1-এ "show ip route" চালাও। 192.168.2.0/24 রাউট কোন next hop ব্যবহার করে? কোনো ডিভাইসের কি সেই ঠিকানা আছে?'], hint: 'On R1:\nenable\nconf t\nno ip route 192.168.2.0 255.255.255.0 10.0.0.3\nip route 192.168.2.0 255.255.255.0 10.0.0.2', check: s => { const r = s.lookup('R1', '192.168.2.10'); return Boolean(r && ((r.kind === 'S' && r.nh === '10.0.0.2') || r.kind === 'O')); }},
        {en: 'PC1 can ping PC2', bn: 'PC1 থেকে PC2-তে ping হয়', hint: 'Ping test: PC1 → 192.168.2.10', check: s => s.ping('PC1', '192.168.2.10').ok}
      ]
    }
  ];

  // ---------- simulation ----------
  function freshConfig(lab) {
    const cfg = {};
    for (const d of lab.devices) {
      if (d.type === 'router') {
        const interfaces = {};
        for (const i of d.ifaces) interfaces[i] = Object.assign({ip: '', mask: '', up: false, desc: '', aclIn: null, aclOut: null, nat: '', ip6: []}, (d.pre.interfaces || {})[i] || {});
        for (const [n, i] of Object.entries(d.pre.interfaces || {})) if (!interfaces[n]) interfaces[n] = Object.assign({ip: '', mask: '', up: true, desc: '', aclIn: null, aclOut: null, nat: '', ip6: []}, i);
        const {interfaces: _i, ...rest} = d.pre;
        cfg[d.id] = merge({hostname: 'Router', enableSecret: '', interfaces, routes: [], routes6: [], v6routing: false, ospf: null, domain: '', rsa: 0, users: {}, vty: {transport: 'all', loginLocal: false}, acls: {}, nat: null, dhcp: {excluded: [], pools: {}, bindings: {}}, saved: false}, rest);
      } else if (d.type === 'switch') {
        const ports = {};
        for (const p of d.ports) ports[p] = {mode: 'dynamic', vlan: 1, channel: null, shut: false, errdis: false, ps: null};
        cfg[d.id] = merge({hostname: 'Switch', vlans: {1: 'default'}, ports, stp: {mode: 'pvst', prio: {}}, saved: false}, d.pre);
      } else if (d.type === 'hub') cfg[d.id] = {hostname: d.id};
      else cfg[d.id] = {hostname: d.id, ip: d.dhcp ? '' : d.ip, mask: d.dhcp ? '' : d.mask, gw: d.dhcp ? '' : d.gw, dns: '', dhcp: Boolean(d.dhcp), ip6: d.ip6 || '', len6: d.len6 || 64, gw6: d.gw6 || ''};
    }
    return cfg;
  }

  // Standard ACL evaluation: first match wins, implicit deny; a missing or empty list permits.
  const aclMatch = (e, ip) => ((ipToInt(ip) & ~ipToInt(e.wild)) >>> 0) === ((ipToInt(e.addr) & ~ipToInt(e.wild)) >>> 0);
  function aclPermits(c, num, ip) {
    if (num == null || num === '') return true;
    const list = c.acls && c.acls[num];
    if (!list || !list.length) return true;
    for (const e of list) if (aclMatch(e, ip)) return e.action === 'permit';
    return false;
  }
  const LACP = {active: ['active', 'passive'], passive: ['active'], on: ['on'], desirable: ['desirable', 'auto'], auto: ['desirable']};

  function makeSim(lab, cfg) {
    const dev = id => lab.devices.find(d => d.id === id);
    const natTable = [], events = [];
    // Effective interfaces: a subinterface is up only when its parent is up and it has an 802.1Q tag.
    const IFS = rid => { const all = cfg[rid].interfaces, out = {}; for (const [n, i] of Object.entries(all)) out[n] = i.parent ? {...i, up: Boolean(i.up && all[i.parent] && all[i.parent].up && i.vlan != null)} : i; return out; };
    const linkOf = (id, port) => lab.links.find(x => (x[0] === id && x[1] === port) || (x[2] === id && x[3] === port));
    const otherEnd = (id, port) => { const l = linkOf(id, port); if (!l) return null; return l[0] === id && l[1] === port ? [l[2], l[3]] : [l[0], l[1]]; };
    // EtherChannel: a member port bundles only when the far end is in a channel group with a compatible mode.
    function bundled(id, port) {
      const p = cfg[id].ports && cfg[id].ports[port];
      if (!p || !p.channel) return false;
      const o = otherEnd(id, port); if (!o || dev(o[0]).type !== 'switch') return false;
      const q = cfg[o[0]].ports[o[1]];
      return Boolean(q && q.channel && (LACP[p.channel.mode] || []).includes(q.channel.mode));
    }
    // Effective layer-2 settings of a switch port (members follow their port-channel).
    function eff(id, port) {
      const p = cfg[id].ports[port];
      if (p.shut || p.errdis) return {up: false, vlan: p.vlan, mode: p.mode};
      if (p.channel) { if (!bundled(id, port)) return {up: false}; const po = cfg[id].ports['po' + p.channel.group] || {mode: 'dynamic', vlan: 1}; return {up: true, mode: po.mode, vlan: po.vlan}; }
      return {up: true, mode: p.mode, vlan: p.vlan};
    }
    function endUp(id, port) { const d = dev(id); if (d.type === 'router') return IFS(id)[port].up; if (d.type === 'switch') return eff(id, port).up; return true; }
    const subsOf = (rid, port) => Object.entries(cfg[rid].interfaces).filter(([, i]) => i.parent === port && i.vlan != null);
    const linkUp = l => endUp(l[0], l[1]) && endUp(l[2], l[3]);
    const l3 = () => {
      const out = [];
      for (const d of lab.devices) {
        if (d.type === 'pc' && cfg[d.id].ip) out.push({dev: d.id, port: 'eth0', ip: cfg[d.id].ip, mask: cfg[d.id].mask});
        if (d.type === 'router') for (const [name, i] of Object.entries(IFS(d.id))) if (i.ip && i.up) out.push({dev: d.id, port: name, ip: i.ip, mask: i.mask});
      }
      return out;
    };
    // Layer-2 segments: union-find over host ports and per-switch VLANs. Trunks carry every VLAN both switches know; VLAN 1 is native.
    function segments() {
      const parent = {};
      const find = x => { parent[x] ??= x; while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
      const union = (a, b) => { parent[find(a)] = find(b); };
      const ends = (id, port) => {
        const d = dev(id);
        if (d.type === 'hub') return {nodes: {native: `${id}:bus`}};
        if (d.type === 'router') { const subs = subsOf(id, port); if (subs.length) { const nodes = {1: `${id}:${port}`}; for (const [n, i] of subs) nodes[i.vlan] = `${id}:${n}`; return {trunk: true, nodes}; } }
        if (d.type !== 'switch') return {nodes: {native: `${id}:${port}`}};
        const e = eff(id, port), vl = cfg[id].vlans;
        if (e.mode === 'trunk') { const nodes = {}; for (const v of Object.keys(vl)) nodes[v] = `${id}:vlan${v}`; return {trunk: true, nodes}; }
        return {nodes: vl[e.vlan] ? {native: `${id}:vlan${e.vlan}`} : {}};
      };
      for (const l of lab.links) {
        if (!linkUp(l)) continue;
        const A = ends(l[0], l[1]), B = ends(l[2], l[3]);
        if (A.trunk && B.trunk) { for (const v of Object.keys(A.nodes)) if (B.nodes[v]) union(A.nodes[v], B.nodes[v]); continue; }
        const a = A.trunk ? A.nodes[1] : A.nodes.native, b = B.trunk ? B.nodes[1] : B.nodes.native;
        if (a && b) union(a, b);
      }
      return (id, port) => {
        const d = dev(id);
        if (d.type === 'hub') return find(`${id}:bus`);
        if (d.type !== 'switch') return find(`${id}:${port}`);
        const e = eff(id, port); return find(`${id}:vlan${e.vlan}`);
      };
    }
    const owner = (ip, seg, segOf) => l3().find(x => x.ip === ip && segOf(x.dev, x.port) === seg);

    function ospfCovers(rid, port) {
      const o = cfg[rid].ospf, i = IFS(rid)[port];
      if (!o || !i || !i.ip || !i.up) return false;
      return o.networks.some(n => ((ipToInt(i.ip) & ~ipToInt(n.wild)) >>> 0) === ((ipToInt(n.addr) & ~ipToInt(n.wild)) >>> 0) && n.area === 0);
    }
    function neighbors(rid, segOf) {
      const out = [];
      for (const [port, i] of Object.entries(IFS(rid))) {
        if (!ospfCovers(rid, port) || cfg[rid].ospf.passive.includes(port)) continue;
        const seg = segOf(rid, port);
        for (const other of lab.devices.filter(d => d.type === 'router' && d.id !== rid)) {
          for (const [op, oi] of Object.entries(IFS(other.id))) {
            if (segOf(other.id, op) === seg && ospfCovers(other.id, op) && !cfg[other.id].ospf.passive.includes(op) && sameNet(i.ip, oi.ip, i.mask)) out.push({router: other.id, ip: oi.ip, port});
          }
        }
      }
      return out;
    }
    function learned(rid) {
      const segOf = segments();
      if (!cfg[rid].ospf) return [];
      const own = new Set(Object.values(IFS(rid)).filter(i => i.ip && i.up).map(i => intToIp(netOf(i.ip, i.mask)) + '/' + i.mask));
      const firstHop = {}, queue = [];
      for (const n of neighbors(rid, segOf)) if (!firstHop[n.router]) { firstHop[n.router] = n.ip; queue.push(n.router); }
      for (let k = 0; k < queue.length; k++) for (const n of neighbors(queue[k], segOf)) if (n.router !== rid && !firstHop[n.router]) { firstHop[n.router] = firstHop[queue[k]]; queue.push(n.router); }
      const routes = [];
      for (const r of queue) for (const [port, i] of Object.entries(IFS(r))) {
        if (!ospfCovers(r, port)) continue;
        const key = intToIp(netOf(i.ip, i.mask)) + '/' + i.mask;
        if (own.has(key) || routes.some(x => x.key === key)) continue;
        routes.push({key, net: intToIp(netOf(i.ip, i.mask)), mask: i.mask, nh: firstHop[r], via: r});
      }
      return routes;
    }
    function lookup(rid, ip) {
      const c = cfg[rid], candidates = [];
      for (const [port, i] of Object.entries(IFS(rid))) if (i.ip && i.up && sameNet(i.ip, ip, i.mask)) candidates.push({len: maskLen(i.mask), kind: 'C', port});
      for (const r of c.routes) if (sameNet(r.net, ip, r.mask)) candidates.push({len: maskLen(r.mask), kind: 'S', nh: r.nh, exitIf: r.exitIf});
      for (const r of learned(rid)) if (sameNet(r.net, ip, r.mask)) candidates.push({len: maskLen(r.mask), kind: 'O', nh: r.nh});
      candidates.sort((a, b) => b.len - a.len || 'CSO'.indexOf(a.kind) - 'CSO'.indexOf(b.kind));
      return candidates[0] || null;
    }
    const natMatches = (c, ip) => Boolean(c.nat && c.acls[c.nat.list] && c.acls[c.nat.list].length && aclPermits(c, c.nat.list, ip));
    // Follow a packet from a device towards dst. Applies ACLs and NAT. Returns {ok, path, reason, src}.
    function forward(fromId, dstIp, srcIp, ctx) {
      ctx = ctx || {nat: {}, log: []};
      const segOf = segments(), path = [fromId], name = id => cfg[id].hostname || id;
      const fail = reason => ({ok: false, path, reason});
      let dst = dstIp, src = srcIp, at = fromId, inPort = null, guard = 0;
      const aclDrop = (rid, port, dir) => { const i = IFS(rid)[port]; const n = dir === 'in' ? i.aclIn : i.aclOut; return aclPermits(cfg[rid], n, src) ? null : L(`${name(rid)} dropped the packet: access list ${n} (${dir} on ${ifLong(port)}) does not permit ${src}.`, `${name(rid)} প্যাকেটটি ফেলে দিয়েছে: access list ${n} (${ifLong(port)}-এ ${dir === 'in' ? 'in' : 'out'}) ${src}-কে অনুমতি দেয় না।`); };
      const arrive = o => { path.push(o.dev); if (dev(o.dev).type === 'router') { const drop = aclDrop(o.dev, o.port, 'in'); if (drop) return drop; at = o.dev; inPort = o.port; } else at = o.dev; return null; };
      if (dev(fromId).type === 'pc') {
        const me = cfg[fromId];
        if (!me.ip) return fail(L(`${fromId} has no IP address yet. Run "ipconfig /renew" on ${fromId} to ask DHCP for one.`, `${fromId}-এর এখনো IP ঠিকানা নেই। DHCP থেকে নিতে ${fromId}-এ "ipconfig /renew" চালাও।`));
        src = me.ip;
        let nh = dst;
        if (!sameNet(me.ip, dst, me.mask)) {
          if (!me.gw) return fail(L(`${fromId} has no default gateway, so it can't reach other networks.`, `${fromId}-এ ডিফল্ট গেটওয়ে নেই, তাই অন্য নেটওয়ার্কে যেতে পারে না।`));
          nh = me.gw;
        }
        const o = owner(nh, segOf(fromId, 'eth0'), segOf);
        if (!o) return fail(nh === dst && dst !== me.gw ? L(`Nothing on ${fromId}'s LAN answers at ${dst}. Check cabling, VLANs and that the interface is up.`, `${fromId}-এর LAN-এ ${dst}-এ কেউ সাড়া দিচ্ছে না। কেবল, VLAN আর ইন্টারফেস চালু কিনা দেখো।`) : L(`${fromId} can't reach its gateway ${nh}. Is the router interface addressed and up, and is the port in the right VLAN?`, `${fromId} তার গেটওয়ে ${nh}-এ পৌঁছাতে পারছে না। রাউটারের ইন্টারফেসে ঠিকানা আছে ও চালু তো, আর পোর্টটি সঠিক VLAN-এ তো?`));
        const drop = arrive(o); if (drop) return fail(drop);
        if (dev(at).type === 'pc') return {ok: true, path, src};
      }
      while (guard++ < 12) {
        const c = cfg[at];
        if (Object.values(IFS(at)).some(i => i.ip === dst && i.up)) {
          const back = ctx.nat[`${at}|${dst}`];
          if (!back) return {ok: true, path, src};
          dst = back; // NAT: translate the inside global address back to the inside local one
        }
        const route = lookup(at, dst);
        if (!route) return fail(L(`${name(at)} has no route to ${dst}. Add a static route or run a routing protocol.`, `${name(at)}-এ ${dst}-এ যাওয়ার কোনো রাউট নেই। Static route দাও বা রাউটিং প্রোটোকল চালাও।`) + (lab.privateTip && isPrivate(dst) ? L(' Private addresses are not routed on the internet: translate them with NAT.', ' Private ঠিকানা ইন্টারনেটে রাউট হয় না: NAT দিয়ে অনুবাদ করো।') : ''));
        let egress, o;
        if (route.kind === 'C') egress = route.port;
        else if (route.exitIf) egress = route.exitIf;
        else { const conn = Object.entries(IFS(at)).find(([, i]) => i.ip && i.up && sameNet(i.ip, route.nh, i.mask)); egress = conn && conn[0]; }
        if (!egress || !IFS(at)[egress]?.up) return fail(L(`${name(at)} sends traffic for ${dst} to ${route.nh || ifLong(route.exitIf)}, but that next hop isn't reachable.`, `${name(at)} ${dst}-এর ট্রাফিক ${route.nh || ifLong(route.exitIf)}-এ পাঠায়, কিন্তু ওই next hop-এ পৌঁছানো যায় না।`));
        if (inPort && c.interfaces[inPort]?.nat === 'inside' && c.interfaces[egress].nat === 'outside' && natMatches(c, src)) {
          const g = c.interfaces[c.nat.iface]?.ip;
          if (g) { ctx.nat[`${at}|${g}`] = src; ctx.log.push({router: at, local: src, global: g, dst: dstIp}); src = g; }
        }
        const out = aclDrop(at, egress, 'out'); if (out) return fail(out);
        if (route.kind === 'C') {
          o = owner(dst, segOf(at, egress), segOf);
          if (!o) return fail(L(`${name(at)} is connected to that network, but nothing answers at ${dst}.`, `${name(at)} ওই নেটওয়ার্কে যুক্ত, কিন্তু ${dst}-এ কেউ সাড়া দিচ্ছে না।`));
        } else if (route.exitIf) {
          o = l3().find(x => x.dev !== at && dev(x.dev).type === 'router' && segOf(x.dev, x.port) === segOf(at, egress));
        } else o = owner(route.nh, segOf(at, egress), segOf);
        if (!o || (route.kind !== 'C' && dev(o.dev).type !== 'router')) return fail(L(`${name(at)} sends traffic for ${dst} to ${route.nh || ifLong(route.exitIf)}, but that next hop isn't reachable.`, `${name(at)} ${dst}-এর ট্রাফিক ${route.nh || ifLong(route.exitIf)}-এ পাঠায়, কিন্তু ওই next hop-এ পৌঁছানো যায় না।`));
        const drop = arrive(o); if (drop) return fail(drop);
        if (dev(at).type === 'pc') return {ok: true, path, src};
      }
      return fail(L('The packet looped between routers. Check the static routes.', 'প্যাকেট রাউটারগুলোর মধ্যে ঘুরছে। Static route দেখো।'));
    }
    const ipOf = id => { const d = dev(id); return d.type === 'pc' ? cfg[id].ip : (Object.values(IFS(id)).find(i => i.ip && i.up) || {}).ip; };
    function ping(fromId, dstIp, opts = {}) {
      if (!isIp(dstIp) && isIp6(dstIp)) return ping6(fromId, dstIp);
      if (!isIp(dstIp)) return {ok: false, path: [fromId], reason: L('Enter a valid IPv4 or IPv6 address.', 'সঠিক IPv4 বা IPv6 ঠিকানা দাও।')};
      if (dev(fromId).type === 'pc') { const blocked = secure(fromId, opts.dry); if (blocked) return {ok: false, path: [fromId], reason: blocked}; }
      const srcIp = dev(fromId).type === 'pc' ? cfg[fromId].ip : (() => { const r = lookup(fromId, dstIp); if (r && r.kind === 'C') return IFS(fromId)[r.port].ip; const conn = r && Object.entries(IFS(fromId)).find(([n, i]) => i.ip && i.up && (n === r.exitIf || (r.nh && sameNet(i.ip, r.nh, i.mask)))); return conn ? conn[1].ip : ipOf(fromId); })();
      const ctx = {nat: {}, log: []};
      const go = forward(fromId, dstIp, srcIp, ctx);
      if (!go.ok) return go;
      const target = go.path[go.path.length - 1];
      if (target === fromId) return go;
      if (dev(target).type === 'pc') { const blocked = secure(target, opts.dry); if (blocked) return {ok: false, path: go.path, reason: L('The request arrived, but the reply is blocked: ', 'অনুরোধ পৌঁছেছে, কিন্তু উত্তর আটকে গেছে: ') + blocked}; }
      const back = forward(target, go.src, dstIp, ctx);
      if (!back.ok) return {ok: false, path: go.path, reason: L(`The request reached ${cfg[target].hostname || target}, but the reply can't get back: `, `অনুরোধ ${cfg[target].hostname || target}-এ পৌঁছেছে, কিন্তু উত্তর ফিরতে পারছে না: `) + back.reason};
      for (const e of ctx.log) if (!natTable.some(x => x.router === e.router && x.local === e.local && x.dst === e.dst)) natTable.push(e);
      return {...go, nat: ctx.log.length > 0};
    }
    // DHCP: the PC broadcasts on its segment; the first router with a matching pool answers.
    function dhcpRequest(pcId) {
      const segOf = segments(), seg = segOf(pcId, 'eth0'), me = cfg[pcId];
      const fail = reason => ({ok: false, reason});
      for (const x of l3()) {
        if (dev(x.dev).type !== 'router' || segOf(x.dev, x.port) !== seg) continue;
        const r = cfg[x.dev];
        const pool = Object.values(r.dhcp.pools).find(p => p.net && sameNet(p.net, x.ip, p.mask) && p.mask === x.mask);
        if (!pool) continue;
        const used = new Set([...l3().filter(y => y.dev !== pcId).map(y => y.ip), ...Object.keys(r.dhcp.bindings).filter(ip => r.dhcp.bindings[ip] !== pcId)]);
        const excluded = n => r.dhcp.excluded.some(([a, b]) => n >= ipToInt(a) && n <= ipToInt(b || a));
        const net = netOf(pool.net, pool.mask), bc = (net | (~ipToInt(pool.mask) >>> 0)) >>> 0;
        const prior = Object.keys(r.dhcp.bindings).find(ip => r.dhcp.bindings[ip] === pcId);
        let pick = prior && !used.has(prior) ? prior : '';
        for (let n = net + 1; !pick && n < bc; n++) if (!excluded(n) && !used.has(intToIp(n))) pick = intToIp(n);
        if (!pick) return fail(L(`${r.hostname}'s pool has no free addresses left.`, `${r.hostname}-এর pool-এ আর কোনো খালি ঠিকানা নেই।`));
        for (const ip of Object.keys(r.dhcp.bindings)) if (r.dhcp.bindings[ip] === pcId) delete r.dhcp.bindings[ip];
        r.dhcp.bindings[pick] = pcId;
        Object.assign(me, {ip: pick, mask: pool.mask, gw: pool.gw || '', dns: pool.dns || ''});
        return {ok: true, ip: pick, mask: pool.mask, gw: pool.gw || '', dns: pool.dns || '', server: x.ip, router: x.dev};
      }
      const anyRouter = l3().some(x => dev(x.dev).type === 'router' && segOf(x.dev, x.port) === seg);
      return fail(anyRouter ? L('No DHCP offer received. The router on this LAN has no pool for this network.', 'কোনো DHCP অফার আসেনি। এই LAN-এর রাউটারে এই নেটওয়ার্কের জন্য pool নেই।') : L('No DHCP offer received. No DHCP server is reachable on this LAN (is the router interface up?).', 'কোনো DHCP অফার আসেনি। এই LAN-এ কোনো DHCP সার্ভারে পৌঁছানো যায় না (রাউটারের ইন্টারফেস চালু তো?)।'));
    }
    // ----- IPv6 -----
    const l3v6 = () => {
      const out = [];
      for (const d of lab.devices) {
        if (d.type === 'pc' && cfg[d.id].ip6) out.push({dev: d.id, port: 'eth0', addr: cfg[d.id].ip6, len: cfg[d.id].len6});
        if (d.type === 'router') for (const [name, i] of Object.entries(IFS(d.id))) if (i.up) for (const a of i.ip6 || []) out.push({dev: d.id, port: name, addr: a.addr, len: a.len});
      }
      return out;
    };
    const owner6 = (addr, seg, segOf) => l3v6().find(x => x.addr === addr && segOf(x.dev, x.port) === seg);
    function lookup6(rid, dst) {
      const d = parse6(dst), cands = [];
      for (const [port, i] of Object.entries(IFS(rid))) if (i.up) for (const a of i.ip6 || []) if (net6(parse6(a.addr), a.len) === net6(d, a.len)) cands.push({len: a.len, kind: 'C', port});
      for (const r of cfg[rid].routes6 || []) if (net6(parse6(r.net), r.len) === net6(d, r.len)) cands.push({len: r.len, kind: 'S', nh: r.nh});
      cands.sort((a, b) => b.len - a.len || 'CS'.indexOf(a.kind) - 'CS'.indexOf(b.kind));
      return cands[0] || null;
    }
    function forward6(fromId, dst) {
      const segOf = segments(), path = [fromId], name = id => cfg[id].hostname || id, fail = reason => ({ok: false, path, reason});
      let at = fromId, guard = 0;
      if (dev(fromId).type === 'pc') {
        const me = cfg[fromId];
        if (!me.ip6) return fail(L(`${fromId} has no IPv6 address.`, `${fromId}-এর IPv6 ঠিকানা নেই।`));
        let nh = dst;
        if (net6(parse6(me.ip6), me.len6) !== net6(parse6(dst), me.len6)) { if (!me.gw6) return fail(L(`${fromId} has no IPv6 default gateway.`, `${fromId}-এ IPv6 ডিফল্ট গেটওয়ে নেই।`)); nh = me.gw6; }
        const o = owner6(nh, segOf(fromId, 'eth0'), segOf);
        if (!o) return fail(nh === dst && dst !== me.gw6 ? L(`Nothing on ${fromId}'s LAN answers at ${dst}.`, `${fromId}-এর LAN-এ ${dst}-এ কেউ সাড়া দিচ্ছে না।`) : L(`${fromId} can't reach its IPv6 gateway ${nh}. Does the router interface have that IPv6 address, and is it up?`, `${fromId} তার IPv6 গেটওয়ে ${nh}-এ পৌঁছাতে পারছে না। রাউটারের ইন্টারফেসে কি ওই IPv6 ঠিকানা আছে, আর চালু তো?`));
        path.push(o.dev); at = o.dev;
        if (dev(at).type === 'pc') return {ok: true, path};
      }
      while (guard++ < 12) {
        if (Object.values(IFS(at)).some(i => i.up && (i.ip6 || []).some(a => a.addr === dst))) return {ok: true, path};
        if (!cfg[at].v6routing && at !== fromId) return fail(L(`${name(at)} received the packet but is not routing IPv6. Enable "ipv6 unicast-routing" on it.`, `${name(at)} প্যাকেট পেয়েছে কিন্তু IPv6 রাউট করছে না। এতে "ipv6 unicast-routing" চালু করো।`));
        const r = lookup6(at, dst);
        if (!r) return fail(L(`${name(at)} has no IPv6 route to ${dst}. Add one with "ipv6 route".`, `${name(at)}-এ ${dst}-এ যাওয়ার IPv6 রাউট নেই। "ipv6 route" দিয়ে যোগ করো।`));
        let o;
        if (r.kind === 'C') o = owner6(dst, segOf(at, r.port), segOf);
        else { const conn = Object.entries(IFS(at)).find(([, i]) => i.up && (i.ip6 || []).some(a => net6(parse6(a.addr), a.len) === net6(parse6(r.nh), a.len))); o = conn && owner6(r.nh, segOf(at, conn[0]), segOf); if (o && dev(o.dev).type !== 'router') o = null; }
        if (!o) return fail(r.kind === 'C' ? L(`${name(at)} is connected to that network, but nothing answers at ${dst}.`, `${name(at)} ওই নেটওয়ার্কে যুক্ত, কিন্তু ${dst}-এ কেউ সাড়া দিচ্ছে না।`) : L(`${name(at)} sends IPv6 traffic for ${dst} to ${r.nh}, but that next hop isn't reachable.`, `${name(at)} ${dst}-এর IPv6 ট্রাফিক ${r.nh}-এ পাঠায়, কিন্তু ওই next hop-এ পৌঁছানো যায় না।`));
        path.push(o.dev); at = o.dev;
        if (dev(at).type === 'pc') return {ok: true, path};
      }
      return fail(L('The packet looped between routers. Check the IPv6 routes.', 'প্যাকেট রাউটারগুলোর মধ্যে ঘুরছে। IPv6 রাউট দেখো।'));
    }
    function ping6(fromId, dstRaw) {
      const dst = norm6(dstRaw);
      if (!dst) return {ok: false, path: [fromId], reason: L('Enter a valid IPv6 address.', 'সঠিক IPv6 ঠিকানা দাও।')};
      const go = forward6(fromId, dst);
      if (!go.ok) return go;
      const target = go.path[go.path.length - 1];
      if (target === fromId) return go;
      let src = dev(fromId).type === 'pc' ? cfg[fromId].ip6 : '';
      if (!src) { const r = lookup6(fromId, dst); const i = r && r.kind === 'C' ? IFS(fromId)[r.port] : Object.values(IFS(fromId)).find(x => x.up && (x.ip6 || []).length); src = i && i.ip6 && i.ip6[0] ? i.ip6[0].addr : ''; }
      const back = forward6(target, src);
      if (!back.ok) return {ok: false, path: go.path, reason: L(`The request reached ${cfg[target].hostname || target}, but the reply can't get back: `, `অনুরোধ ${cfg[target].hostname || target}-এ পৌঁছেছে, কিন্তু উত্তর ফিরতে পারছে না: `) + back.reason};
      return go;
    }
    // ----- spanning tree (802.1D/RSTP roles for one VLAN; equal-cost ties broken by bridge ID, then port ID) -----
    const portCost = p => (/^fa/.test(p) ? 19 : 4);
    const macOfSw = id => cfg[id].mac || dev(id).mac || '0000.0000.0000';
    const bidOf = (id, vlan = 1) => ({prio: (cfg[id].stp && cfg[id].stp.prio && cfg[id].stp.prio[vlan] != null ? cfg[id].stp.prio[vlan] : 32768) + vlan, mac: macOfSw(id)});
    const cmpBid = (a, b) => a.prio - b.prio || (a.mac < b.mac ? -1 : a.mac > b.mac ? 1 : 0);
    function stp(vlan = 1) {
      const sws = lab.devices.filter(d => d.type === 'switch').map(d => d.id);
      if (!sws.length) return null;
      const pid = (id, port) => dev(id).ports.indexOf(port) + 1;
      const sl = lab.links.filter(l => dev(l[0]).type === 'switch' && dev(l[2]).type === 'switch' && linkUp(l));
      const root = sws.slice().sort((a, b) => cmpBid(bidOf(a, vlan), bidOf(b, vlan)))[0];
      const cost = {[root]: 0};
      for (let k = 0; k < sws.length + 1; k++) for (const [a, ap, b, bp] of sl) { if (cost[a] != null && (cost[b] == null || cost[a] + portCost(bp) < cost[b])) cost[b] = cost[a] + portCost(bp); if (cost[b] != null && (cost[a] == null || cost[b] + portCost(ap) < cost[a])) cost[a] = cost[b] + portCost(ap); }
      const rootPort = {};
      for (const id of sws) {
        if (id === root || cost[id] == null) continue;
        const cands = [];
        for (const [a, ap, b, bp] of sl) { if (a === id) cands.push({port: ap, c: cost[b] + portCost(ap), n: bidOf(b, vlan), np: pid(b, bp)}); if (b === id) cands.push({port: bp, c: cost[a] + portCost(bp), n: bidOf(a, vlan), np: pid(a, ap)}); }
        cands.sort((x, y) => x.c - y.c || cmpBid(x.n, y.n) || x.np - y.np);
        if (cands[0]) rootPort[id] = cands[0].port;
      }
      const ports = {};
      for (const id of sws) { ports[id] = {}; for (const p of dev(id).ports) { const e = eff(id, p); const l = linkOf(id, p); if (e.up && l && linkUp(l)) ports[id][p] = {role: 'Desg', state: 'FWD', cost: portCost(p), id: pid(id, p)}; } }
      for (const [a, ap, b, bp] of sl) {
        const A = [cost[a] ?? 1e9, bidOf(a, vlan), pid(a, ap)], B = [cost[b] ?? 1e9, bidOf(b, vlan), pid(b, bp)];
        const aDesg = A[0] - B[0] || cmpBid(A[1], B[1]) || A[2] - B[2];
        const [dId, dP, oId, oP] = aDesg < 0 ? [a, ap, b, bp] : [b, bp, a, ap];
        ports[dId][dP] = {...ports[dId][dP], role: 'Desg', state: 'FWD'};
        ports[oId][oP] = {...ports[oId][oP], role: rootPort[oId] === oP ? 'Root' : 'Altn', state: rootPort[oId] === oP ? 'FWD' : 'BLK'};
      }
      return {root, cost, rootPort, ports, bid: id => bidOf(id, vlan)};
    }
    // ----- port security: switches learn a PC's MAC on the access port it enters -----
    const macOf = id => cfg[id].mac || dev(id).mac || ('0050.7966.68' + String(lab.devices.indexOf(dev(id)) + 1).padStart(2, '0'));
    function edgePort(pcId) {
      const o = otherEnd(pcId, 'eth0'); if (!o) return null;
      if (dev(o[0]).type === 'switch') return o;
      if (dev(o[0]).type === 'hub') for (const l of lab.links.filter(x => x[0] === o[0] || x[2] === o[0])) { const far = l[0] === o[0] ? [l[2], l[3]] : [l[0], l[1]]; if (dev(far[0]).type === 'switch') return far; }
      return null;
    }
    function secure(pcId, dry) {
      const ep = edgePort(pcId); if (!ep) return null;
      const [sw, port] = ep, p = cfg[sw].ports[port];
      if (!p || !p.ps || !p.ps.on || p.shut || p.errdis) return null;
      const mac = macOf(pcId), ps = p.ps, known = ps.sticky.includes(mac) || ps.dyn.includes(mac);
      if (!dry) ps.last = mac;
      if (known) return null;
      if (ps.sticky.length + ps.dyn.length < ps.max) { if (!dry) (ps.stickyOn ? ps.sticky : ps.dyn).push(mac); return null; }
      const short = ifLong(port).replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi'), host = cfg[sw].hostname;
      if (!dry) {
        ps.violations = (ps.violations || 0) + 1;
        if (ps.mode === 'shutdown') { p.errdis = true; events.push({dev: sw, text: `%PM-4-ERR_DISABLE: psecure-violation error detected on ${short}, putting ${short} in err-disable state`}); }
        else if (ps.mode === 'restrict') events.push({dev: sw, text: `%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${mac} on port ${short}.`});
      }
      return ps.mode === 'shutdown'
        ? L(`${host} ${short} shut itself down: ${pcId}'s MAC address ${mac} is not allowed (maximum ${ps.max}). The port is now err-disabled.`, `${host} ${short} নিজেকে বন্ধ করে দিয়েছে: ${pcId}-এর MAC ঠিকানা ${mac} অনুমোদিত নয় (সর্বোচ্চ ${ps.max})। পোর্টটি এখন err-disabled।`)
        : L(`${host} ${short} drops frames from ${pcId} (${mac}): port security allows only ${ps.max} MAC address${ps.max > 1 ? 'es' : ''}.`, `${host} ${short} ${pcId} (${mac})-এর frame ফেলে দেয়: port security শুধু ${ps.max}টি MAC ঠিকানা অনুমতি দেয়।`);
    }
    const routeFor = (rid, ip) => { const r = lookup(rid, ip); return Boolean(r && r.kind !== 'C'); };
    return {cfg, ping6, forward6, lookup6, stp, macOf, secure, events, ping, learned, routeFor, ospfOn: ospfCovers, lookup, bundled, eff, linkUp, dhcpRequest, natTable, aclPermits: (rid, n, ip) => aclPermits(cfg[rid], n, ip)};
  }

  // ---------- IOS-like shell ----------
  const PROMPTS = {user: '>', priv: '#', config: '(config)#', if: '(config-if)#', router: '(config-router)#', vlan: '(config-vlan)#', line: '(config-line)#', dhcp: '(dhcp-config)#'};
  const ONE = new Set(['terminal']);
  function tokenMatch(pattern, words) {
    const toks = pattern.split(' '), args = [];
    let i = 0;
    for (const tk of toks) {
      const w = words[i];
      if (tk.startsWith('<')) {
        if (tk === '<rest>') { if (w === undefined) return {partial: true}; args.push(words.slice(i).join(' ')); i = words.length; continue; }
        if (w === undefined) return {partial: true};
        if (tk === '<if>') { let key = ifKey(w); if (!key && words[i + 1] !== undefined) { key = ifKey(w + words[i + 1]); if (key) i++; } if (!key) return null; args.push(key); i++; continue; }
        if (tk === '<ip>' && !isIp(w)) return null;
        if (tk === '<ip6>' && !isIp6(w)) return null;
        if (tk === '<ip6p>' && !pfx6(w)) return null;
        if (tk === '<num>' && !/^\d+$/.test(w)) return null;
        args.push(tk === '<num>' ? Number(w) : w); i++;
        continue;
      }
      if (w === undefined) return {partial: true};
      const min = ONE.has(tk) ? 1 : Math.min(2, tk.length);
      if (!(tk.startsWith(w.toLowerCase()) && w.length >= min)) return null;
      i++;
    }
    return i === words.length ? {args} : null;
  }

  function makeShell(lab, sim, devId, out) {
    const d = lab.devices.find(x => x.id === devId), c = sim.cfg[devId];
    const sh = {mode: 'user', iface: '', ifaces: [], history: []};
    const say = (text, cls = '') => out.push({text, cls});
    const err = msg => say(msg, 'err');
    const routerOnly = d.type === 'router', switchOnly = d.type === 'switch';
    const prompt = () => `${c.hostname}${PROMPTS[sh.mode]}`;
    const iface = () => (routerOnly ? c.interfaces[sh.iface] : c.ports[sh.iface]);

    const showIpIntBrief = () => {
      const rows = [['Interface', 'IP-Address', 'OK?', 'Method', 'Status', 'Protocol']];
      if (routerOnly) for (const [n, i] of Object.entries(c.interfaces)) { const par = i.parent ? c.interfaces[i.parent] : null; const adminUp = i.up && (!par || par.up); rows.push([ifLong(n), i.ip || 'unassigned', 'YES', i.ip ? 'manual' : 'unset', adminUp ? 'up' : 'administratively down', adminUp && linkUp(i.parent || n) && (!par || i.vlan != null) ? 'up' : 'down']); }
      else for (const n of Object.keys(c.ports)) rows.push([ifLong(n), 'unassigned', 'YES', 'unset', c.ports[n].shut ? 'administratively down' : linkUp(n) ? 'up' : 'down', linkUp(n) ? 'up' : c.ports[n].errdis ? 'down (err-disabled)' : 'down']);
      if (switchOnly) rows.forEach(r => { r[0] = r[0].replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa'); });
      say(rows.map(r => r[0].padEnd(23) + r[1].padEnd(16) + r[2].padEnd(4) + r[3].padEnd(7) + r[4].padEnd(22) + r[5]).join('\n'));
    };
    const linkUp = port => { if (switchOnly && /^po/.test(port)) return Object.keys(c.ports).some(p => c.ports[p].channel && 'po' + c.ports[p].channel.group === port && sim.bundled(devId, p)); const l = lab.links.find(x => (x[0] === devId && x[1] === port) || (x[2] === devId && x[3] === port)); return l ? sim.linkUp(l) : false; };
    const showRoute = () => {
      const dflt = c.routes.find(r => r.net === '0.0.0.0' && r.mask === '0.0.0.0');
      const lines = ['Codes: C - connected, L - local, S - static, O - OSPF, * - candidate default', '', dflt ? `Gateway of last resort is ${dflt.nh || ifLong(dflt.exitIf)} to network 0.0.0.0` : 'Gateway of last resort is not set', ''];
      for (const [n, i] of Object.entries(c.interfaces)) if (i.ip && i.up && (!i.parent || (c.interfaces[i.parent].up && i.vlan != null))) { lines.push(`C        ${intToIp(netOf(i.ip, i.mask))}/${maskLen(i.mask)} is directly connected, ${ifLong(n)}`); lines.push(`L        ${i.ip}/32 is directly connected, ${ifLong(n)}`); }
      for (const r of c.routes) lines.push(`${r.net === '0.0.0.0' && r.mask === '0.0.0.0' ? 'S*' : 'S '}       ${r.net}/${maskLen(r.mask)} ${r.exitIf ? `is directly connected, ${ifLong(r.exitIf)}` : `[1/0] via ${r.nh}`}`);
      for (const r of sim.learned(devId)) lines.push(`O        ${r.net}/${maskLen(r.mask)} [110/2] via ${r.nh}`);
      say(lines.length > 4 ? lines.join('\n') : lines.concat(['% No routes (no interfaces are up with an address).']).join('\n'));
    };
    const showRun = () => {
      const lines = ['Building configuration...', '!', `hostname ${c.hostname}`, '!'];
      if (routerOnly) {
        if (c.enableSecret) lines.push('enable secret 9 $9$hashed$secret');
        if (c.domain) lines.push(`ip domain name ${c.domain}`);
        for (const [u] of Object.entries(c.users)) lines.push(`username ${u} secret 9 $9$hashed$secret`);
        lines.push('!');
        for (const [a, b] of c.dhcp.excluded) lines.push(`ip dhcp excluded-address ${a}${b && b !== a ? ' ' + b : ''}`);
        for (const [name, pl] of Object.entries(c.dhcp.pools)) { lines.push(`ip dhcp pool ${name}`); if (pl.net) lines.push(` network ${pl.net} ${pl.mask}`); if (pl.gw) lines.push(` default-router ${pl.gw}`); if (pl.dns) lines.push(` dns-server ${pl.dns}`); lines.push('!'); }
        for (const [n, i] of Object.entries(c.interfaces)) { lines.push(`interface ${ifLong(n)}`); if (i.desc) lines.push(` description ${i.desc}`); if (i.vlan != null) lines.push(` encapsulation dot1Q ${i.vlan}`); lines.push(i.ip ? ` ip address ${i.ip} ${i.mask}` : ' no ip address'); for (const x of i.ip6 || []) lines.push(` ipv6 address ${x.addr.toUpperCase()}/${x.len}`); if (i.aclIn != null) lines.push(` ip access-group ${i.aclIn} in`); if (i.aclOut != null) lines.push(` ip access-group ${i.aclOut} out`); if (i.nat) lines.push(` ip nat ${i.nat}`); if (!i.up) lines.push(' shutdown'); lines.push('!'); }
        if (c.v6routing) lines.splice(4, 0, 'ipv6 unicast-routing', '!');
        if (c.nat) lines.push(`ip nat inside source list ${c.nat.list} interface ${ifLong(c.nat.iface)}${c.nat.overload ? ' overload' : ''}`);
        if (c.ospf) { lines.push(`router ospf ${c.ospf.pid}`); if (c.ospf.rid) lines.push(` router-id ${c.ospf.rid}`); for (const p of c.ospf.passive) lines.push(` passive-interface ${ifLong(p)}`); for (const n of c.ospf.networks) lines.push(` network ${n.addr} ${n.wild} area ${n.area}`); lines.push('!'); }
        for (const r of c.routes) lines.push(`ip route ${r.net} ${r.mask} ${r.nh || ifLong(r.exitIf)}`);
        for (const r of c.routes6 || []) lines.push(`ipv6 route ${r.net.toUpperCase()}/${r.len} ${r.nh.toUpperCase()}`);
        for (const [n, list] of Object.entries(c.acls)) for (const e of list) lines.push(`access-list ${n} ${e.action} ${aclText(e)}`);
        lines.push('!', 'line vty 0 4', c.vty.loginLocal ? ' login local' : ' login', ` transport input ${c.vty.transport}`);
      } else {
        for (const [n, p] of Object.entries(c.ports)) { lines.push(`interface ${ifLong(n)}`); if (p.mode !== 'dynamic') lines.push(` switchport mode ${p.mode}`); if (p.vlan !== 1) lines.push(` switchport access vlan ${p.vlan}`); if (p.channel) lines.push(` channel-group ${p.channel.group} mode ${p.channel.mode}`); if (p.ps) { if (p.ps.on) lines.push(' switchport port-security'); if (p.ps.max !== 1) lines.push(` switchport port-security maximum ${p.ps.max}`); if (p.ps.stickyOn) lines.push(' switchport port-security mac-address sticky'); for (const m of p.ps.sticky) lines.push(` switchport port-security mac-address sticky ${m}`); if (p.ps.mode !== 'shutdown') lines.push(` switchport port-security violation ${p.ps.mode}`); } if (p.portfast) lines.push(' spanning-tree portfast'); if (p.shut) lines.push(' shutdown'); lines.push('!'); }
        if (c.stp && c.stp.mode !== 'pvst') lines.splice(4, 0, `spanning-tree mode ${c.stp.mode}`);
        for (const [v, pr] of Object.entries((c.stp && c.stp.prio) || {})) lines.splice(4, 0, `spanning-tree vlan ${v} priority ${pr}`);
      }
      lines.push('end');
      say(lines.join('\n'));
    };
    const showVlan = () => {
      const lines = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
      const access = ([n, p]) => !/^po/.test(n) && !p.channel && p.mode !== 'trunk';
      for (const [v, name] of Object.entries(c.vlans).sort((a, b) => a[0] - b[0])) lines.push(`${String(v).padEnd(5)}${name.padEnd(33)}active    ${Object.entries(c.ports).filter(([n, p]) => access([n, p]) && p.vlan === Number(v)).map(([n]) => ifLong(n).replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi')).join(', ')}`);
      const orphan = Object.entries(c.ports).filter(([n, p]) => access([n, p]) && !c.vlans[p.vlan]);
      if (orphan.length) lines.push('', ...orphan.map(([n, p]) => `% ${ifLong(n)} is assigned to VLAN ${p.vlan}, which does not exist: the port is inactive.`));
      say(lines.join('\n'));
    };
    const doPing = ip => { const r = sim.ping(devId, ip); say(`Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${ip}, timeout is 2 seconds:\n${r.ok ? '!!!!!' : '.....'}\nSuccess rate is ${r.ok ? '100 percent (5/5)' : '0 percent (0/5)'}`, r.ok ? 'ok' : 'err'); if (!r.ok && r.reason) say('! ' + r.reason, 'sys'); };

    const aclText = e => (e.wild === '255.255.255.255' ? 'any' : e.wild === '0.0.0.0' ? `host ${e.addr}` : `${e.addr} ${e.wild}`);
    const showAcl = () => { const lines = []; for (const [n, list] of Object.entries(c.acls || {})) { lines.push(`Standard IP access list ${n}`); list.forEach((e, k) => lines.push(`    ${(k + 1) * 10} ${e.action.padEnd(6)} ${e.wild === '255.255.255.255' ? 'any' : e.wild === '0.0.0.0' ? e.addr : `${e.addr}, wildcard bits ${e.wild}`}`)); } say(lines.length ? lines.join('\n') : '% No access lists are configured.'); };
    function addAcl(num, action, rest) {
      if (!routerOnly) return err('% Invalid input detected.');
      if (num >= 100 && num <= 199) return err('% This lab uses standard access lists (1-99). Extended lists (100-199) also match destinations and ports.');
      if (!(num >= 1 && num <= 99)) return err('% Standard access lists use numbers 1-99.');
      action = action.toLowerCase();
      if (!['permit', 'deny'].includes(action)) return err('% Invalid input detected. Use permit or deny.');
      const w = rest.trim().split(/\s+/); let e;
      if (w[0] === 'any') e = {addr: '0.0.0.0', wild: '255.255.255.255'};
      else if (w[0] === 'host' && isIp(w[1] || '')) e = {addr: w[1], wild: '0.0.0.0'};
      else if (isIp(w[0]) && (!w[1] || isIp(w[1]))) e = {addr: w[0], wild: w[1] || '0.0.0.0'};
      else return err('% Invalid input detected. Examples: host 192.168.1.20 · 192.168.1.0 0.0.0.255 · any');
      c.acls[num] ??= [];
      c.acls[num].push({action, ...e});
    }
    const doRenew = () => {
      const r = sim.dhcpRequest(devId);
      if (!r.ok) return say(`DHCP request failed.\n! ${r.reason}`, 'err');
      say(`Ethernet adapter:\n   IPv4 Address. . . : ${r.ip}\n   Subnet Mask . . . : ${r.mask}\n   Default Gateway . : ${r.gw || '(none)'}\n   DNS Server. . . . : ${r.dns || '(none)'}\n   DHCP Server . . . : ${r.server}`, 'ok');
    };
    function parseRange(text) {
      const m = /^([a-z-]+?)-?\s*(\d+\/)(\d+)\s*-\s*(?:[a-z-]+\s*\d+\/)?(\d+)$/i.exec(String(text).trim());
      if (!m) return null;
      const base = ifKey(m[1] + m[2] + m[3]); if (!base) return null;
      const pre = base.slice(0, base.lastIndexOf('/') + 1), out = [];
      for (let k = Number(m[3]); k <= Number(m[4]); k++) out.push(pre + k);
      return out.length ? out : null;
    }
    const setChannel = (group, mode) => {
      if (!switchOnly) return err('% Invalid input detected.');
      mode = mode.toLowerCase();
      if (!LACP[mode]) return err('% Invalid input detected. Modes: active, passive (LACP), desirable, auto (PAgP), on.');
      if (/^po/.test(sh.iface)) return err('% Use channel-group on the member ports, not the port-channel.');
      iface().channel = {group, mode};
      if (!c.ports['po' + group]) { c.ports['po' + group] = {mode: 'dynamic', vlan: 1, channel: null, po: true}; say(`Creating a port-channel interface Port-channel ${group}`, 'sys'); }
    };
    function psSet(fn, enabling) {
      if (!switchOnly) return err('% Invalid input detected.');
      const p = iface();
      if (p.mode !== 'access') return err(`Command rejected: ${ifLong(sh.iface)} is a ${p.mode === 'trunk' ? 'trunk' : 'dynamic'} port. Use "switchport mode access" first.`);
      p.ps ??= {on: false, max: 1, stickyOn: false, mode: 'shutdown', sticky: [], dyn: [], violations: 0, last: ''};
      fn(p.ps);
    }
    function showPs(port) {
      if (!switchOnly) return err('% Invalid input detected.');
      const p = c.ports[port]; if (!p) return err('% Invalid interface');
      const ps = p.ps || {on: false, max: 1, stickyOn: false, mode: 'shutdown', sticky: [], dyn: [], violations: 0, last: ''};
      say([`Port Security              : ${ps.on ? 'Enabled' : 'Disabled'}`, `Port Status                : ${!ps.on ? 'Secure-down' : p.errdis ? 'Secure-shutdown' : 'Secure-up'}`, `Violation Mode             : ${ps.mode[0].toUpperCase() + ps.mode.slice(1)}`, 'Aging Time                 : 0 mins', `Maximum MAC Addresses      : ${ps.max}`, `Total MAC Addresses        : ${ps.sticky.length + ps.dyn.length}`, 'Configured MAC Addresses   : 0', `Sticky MAC Addresses       : ${ps.sticky.length}`, `Last Source Address:Vlan   : ${ps.last ? ps.last + ':' + p.vlan : '0000.0000.0000:0'}`, `Security Violation Count   : ${ps.violations || 0}`].join('\n'));
    }
    function showStp(vlan) {
      if (!switchOnly) return err('% Invalid input detected.');
      const t = sim.stp(vlan); if (!t) return;
      if (vlan !== 1 && !c.vlans[vlan]) return err(`% VLAN ${vlan} does not exist in this lab (only VLAN 1 runs spanning tree here).`);
      c.stpSeen = true; c.stpSeenRoot = t.root;
      const rb = t.bid(t.root), me = t.bid(devId), rp = t.rootPort[devId];
      const nm = n => ifLong(n).replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa');
      const lines = [`VLAN${String(vlan).padStart(4, '0')}`, `  Spanning tree enabled protocol ${c.stp.mode === 'rapid-pvst' ? 'rstp' : 'ieee'}`, `  Root ID    Priority    ${rb.prio}`, `             Address     ${rb.mac}`, t.root === devId ? '             This bridge is the root' : `             Cost        ${t.cost[devId]}`, ...(t.root === devId ? [] : [`             Port        ${d.ports.indexOf(rp) + 1} (${ifLong(rp)})`]), '', `  Bridge ID  Priority    ${me.prio}  (priority ${me.prio - vlan} sys-id-ext ${vlan})`, `             Address     ${me.mac}`, '', 'Interface           Role Sts Cost      Prio.Nbr Type', '------------------- ---- --- --------- -------- --------------------------------'];
      for (const [n, x] of Object.entries(t.ports[devId] || {})) lines.push(`${nm(n).padEnd(20)}${x.role.padEnd(5)}${x.state.padEnd(4)}${String(x.cost).padEnd(10)}128.${String(x.id).padEnd(5)}${c.stp.mode === 'rapid-pvst' ? 'P2p' : 'P2p'}`);
      say(lines.join('\n'));
    }
    const showEther = () => {
      const groups = [...new Set(Object.values(c.ports).filter(p => p.channel).map(p => p.channel.group))].sort((a, b) => a - b);
      const lines = ['Flags:  D - down        P - bundled in port-channel', '        I - stand-alone s - suspended', '        S - Layer2      U - in use', '', `Number of channel-groups in use: ${groups.length}`, 'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+-----------------------------------------------'];
      for (const g of groups) {
        const members = Object.entries(c.ports).filter(([, p]) => p.channel && p.channel.group === g);
        const any = members.some(([n]) => sim.bundled(devId, n)), mode = members[0][1].channel.mode;
        lines.push(`${String(g).padEnd(7)}${`Po${g}(${any ? 'SU' : 'SD'})`.padEnd(14)}${(['active', 'passive'].includes(mode) ? 'LACP' : ['desirable', 'auto'].includes(mode) ? 'PAgP' : '-').padEnd(12)}${members.map(([n]) => `${ifLong(n).replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa')}(${sim.bundled(devId, n) ? 'P' : 's'})`).join('  ')}`);
      }
      say(lines.join('\n'));
    };
    const showTrunk = () => {
      const rows = Object.keys(c.ports).filter(n => { const p = c.ports[n]; if (/^po/.test(n)) return p.mode === 'trunk' && linkUp(n); if (p.channel) return false; return p.mode === 'trunk' && linkUp(n); });
      if (!rows.length) return say('% No trunks are up. A trunk needs "switchport mode trunk" (on the port-channel for EtherChannel links) and a working link.', 'sys');
      const nm = n => ifLong(n).replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Port-channel', 'Po');
      say(['Port        Mode         Encapsulation  Status        Native vlan', ...rows.map(n => `${nm(n).padEnd(12)}on           802.1q         trunking      1`), '', 'Port        Vlans allowed and active in management domain', ...rows.map(n => `${nm(n).padEnd(12)}${Object.keys(c.vlans).join(',')}`)].join('\n'));
    };

    // Command table: [modes, pattern, handler]
    const cmds = [
      [['user'], 'enable', () => { sh.mode = 'priv'; }],
      [['priv'], 'disable', () => { sh.mode = 'user'; }],
      [['priv'], 'configure terminal', () => { sh.mode = 'config'; say('Enter configuration commands, one per line.  End with CNTL/Z.'); }],
      [['user', 'priv'], 'ping <ip>', a => doPing(a[0])],
      [['user', 'priv'], 'show ip interface brief', showIpIntBrief],
      [['user', 'priv'], 'show ip route', () => (routerOnly ? showRoute() : err('% Invalid input detected (switches in this lab do not route).'))],
      [['priv'], 'show running-config', showRun],
      [['user', 'priv'], 'show vlan brief', () => (switchOnly ? showVlan() : err('% Invalid input detected.'))],
      [['user', 'priv'], 'show ip ospf neighbor', () => {
        if (!routerOnly) return err('% Invalid input detected.');
        const lines = ['Neighbor ID     Pri   State           Dead Time   Address         Interface'];
        for (const r of [...new Set(sim.learned(devId).map(x => x.via))]) {
          const other = sim.cfg[r];
          const shared = Object.entries(other.interfaces).find(([, i]) => i.ip && Object.values(c.interfaces).some(m => m.ip && sameNet(m.ip, i.ip, m.mask)));
          const mine = shared && Object.entries(c.interfaces).find(([, m]) => m.ip && sameNet(m.ip, shared[1].ip, m.mask));
          const rid = other.ospf.rid || Object.values(other.interfaces).map(i => i.ip).filter(Boolean).sort((a, b) => ipToInt(b) - ipToInt(a))[0] || '';
          lines.push(`${rid.padEnd(16)}1     FULL/  -        00:00:35    ${(shared ? shared[1].ip : '').padEnd(16)}${mine ? ifLong(mine[0]) : ''}`);
        }
        say(lines.join('\n'));
      }],
      [['priv'], 'copy running-config startup-config', () => { c.saved = true; say('Destination filename [startup-config]?\nBuilding configuration...\n[OK]', 'ok'); }],
      [['priv'], 'write memory', () => { c.saved = true; say('Building configuration...\n[OK]', 'ok'); }],
      [['priv'], 'write', () => { c.saved = true; say('Building configuration...\n[OK]', 'ok'); }],
      [['config', 'if', 'router', 'vlan', 'line', 'dhcp'], 'end', () => { sh.mode = 'priv'; }],
      [['config'], 'hostname <word>', a => { c.hostname = a[0]; }],
      [['config'], 'enable secret <word>', a => { if (routerOnly) c.enableSecret = a[0]; }],
      [['config'], 'service password-encryption', () => {}],
      [['config'], 'no ip domain-lookup', () => {}],
      [['config'], 'no ip domain lookup', () => {}],
      [['config', 'if', 'router', 'vlan', 'line', 'dhcp'], 'interface <if>', a => {
        if (switchOnly && /^po\d+$/.test(a[0]) && !c.ports[a[0]]) c.ports[a[0]] = {mode: 'dynamic', vlan: 1, channel: null, po: true};
        if (routerOnly && a[0].includes('.') && !c.interfaces[a[0]]) { const parent = a[0].split('.')[0]; if (!c.interfaces[parent] || c.interfaces[parent].parent) return err(`% Invalid interface: ${ifLong(parent)} does not exist on ${c.hostname}.`); c.interfaces[a[0]] = {ip: '', mask: '', up: true, desc: '', aclIn: null, aclOut: null, nat: '', ip6: [], vlan: null, parent}; }
        if (switchOnly && a[0].includes('.')) return err('% Switch ports in this lab have no subinterfaces.');
        const exists = routerOnly ? c.interfaces[a[0]] : switchOnly ? c.ports[a[0]] : null;
        if (!exists) return err(`% Invalid interface: ${ifLong(a[0])} does not exist on ${c.hostname}.`);
        sh.mode = 'if'; sh.iface = a[0]; sh.ifaces = [a[0]];
      }],
      [['if'], 'ip address <ip> <ip>', a => { if (!routerOnly) return err('% This switch port is layer 2 only.'); if (iface().parent && iface().vlan == null) return err('% Configuring IP routing on a LAN subinterface is only allowed if that subinterface is already configured as part of an IEEE 802.1Q vLAN. Use "encapsulation dot1q <vlan>" first.'); if (maskLen(a[1]) < 1) return err('% Bad mask ' + a[1]); const net = netOf(a[0], a[1]), bc = (net | (~ipToInt(a[1]) >>> 0)) >>> 0; if (maskLen(a[1]) < 31 && (ipToInt(a[0]) === net || ipToInt(a[0]) === bc)) return err('% Bad address: that is the network or broadcast address.'); const clash = Object.entries(c.interfaces).find(([n, i]) => n !== sh.iface && i.ip && sameNet(i.ip, a[0], i.mask)); if (clash) return err(`% ${intToIp(net)} overlaps with ${ifLong(clash[0])}`); Object.assign(iface(), {ip: a[0], mask: a[1]}); }],
      [['if'], 'no ip address', () => { if (routerOnly) Object.assign(iface(), {ip: '', mask: ''}); }],
      [['if'], 'no shutdown', () => { if (routerOnly) { iface().up = true; say(`%LINK-5-CHANGED: Interface ${ifLong(sh.iface)}, changed state to up`, 'sys'); } else if (switchOnly && iface()) { const p = iface(), was = p.errdis; p.shut = false; p.errdis = false; say(`%LINK-3-UPDOWN: Interface ${ifLong(sh.iface)}, changed state to ${linkUp(sh.iface) ? 'up' : 'down'}${was ? ' (recovered from err-disabled)' : ''}`, 'sys'); } }],
      [['if'], 'shutdown', () => { if (routerOnly) { iface().up = false; say(`%LINK-5-CHANGED: Interface ${ifLong(sh.iface)}, changed state to administratively down`, 'sys'); } else if (switchOnly && iface()) { iface().shut = true; say(`%LINK-5-CHANGED: Interface ${ifLong(sh.iface)}, changed state to administratively down`, 'sys'); } }],
      [['if'], 'encapsulation dot1q <num>', a => { if (!routerOnly) return err('% Invalid input detected.'); if (!iface().parent) return err('% Configure encapsulation on a subinterface, for example: interface g0/0.10'); if (a[0] < 1 || a[0] > 4094) return err('% Bad VLAN'); const clash = Object.entries(c.interfaces).find(([n, i]) => n !== sh.iface && i.parent === iface().parent && i.vlan === a[0]); if (clash) return err(`% VLAN ${a[0]} is already used on ${ifLong(clash[0])}`); iface().vlan = a[0]; }],
      [['if'], 'encapsulation dot1q <num> native', a => { if (!routerOnly || !iface().parent) return err('% Invalid input detected.'); iface().vlan = a[0]; }],
      // IPv6
      [['config'], 'ipv6 unicast-routing', () => { if (!routerOnly) return err('% Invalid input detected.'); c.v6routing = true; }],
      [['config'], 'no ipv6 unicast-routing', () => { if (routerOnly) c.v6routing = false; }],
      [['if'], 'ipv6 address <ip6p>', a => { if (!routerOnly) return err('% Invalid input detected.'); const x = pfx6(a[0]); if (x.len > 127 || x.len < 8) return err('% Use a prefix length such as /64.'); if ((x.a & ~mask6(x.len)) === 0n) return err('% That is the network (subnet-router anycast) address; use a host address such as ::1.'); const clash = Object.entries(c.interfaces).find(([n, i]) => n !== sh.iface && (i.ip6 || []).some(y => y.len === x.len && net6(parse6(y.addr), x.len) === net6(x.a, x.len))); if (clash) return err(`% ${fmt6(net6(x.a, x.len))}/${x.len} overlaps with ${ifLong(clash[0])}`); iface().ip6 = (iface().ip6 || []).filter(y => y.addr !== x.addr); iface().ip6.push({addr: x.addr, len: x.len}); }],
      [['if'], 'no ipv6 address', () => { if (routerOnly) iface().ip6 = []; }],
      [['if'], 'ipv6 enable', () => {}],
      [['config'], 'ipv6 route <ip6p> <ip6>', a => { if (!routerOnly) return err('% Invalid input detected.'); const x = pfx6(a[0]); if ((x.a & ~mask6(x.len)) !== 0n) return err('% Inconsistent address and prefix length: use the network address, for example 2001:db8:2::/64.'); const nh = norm6(a[1]); if (!c.routes6.some(r => r.net === x.addr && r.len === x.len && r.nh === nh)) c.routes6.push({net: x.addr, len: x.len, nh}); }],
      [['config'], 'no ipv6 route <ip6p> <ip6>', a => { const x = pfx6(a[0]), nh = norm6(a[1]); c.routes6 = c.routes6.filter(r => !(r.net === x.addr && r.len === x.len && r.nh === nh)); }],
      [['user', 'priv'], 'ping <ip6>', a => doPing(norm6(a[0]))],
      [['user', 'priv'], 'ping ipv6 <ip6>', a => doPing(norm6(a[0]))],
      [['user', 'priv'], 'show ipv6 interface brief', () => {
        if (!routerOnly) return err('% Invalid input detected.');
        const idx = lab.devices.indexOf(d) + 1, lines = [];
        for (const [n, i] of Object.entries(c.interfaces)) { const ok = i.up && (!i.parent || (c.interfaces[i.parent].up && i.vlan != null)); lines.push(`${ifLong(n).padEnd(26)}[${i.up ? (ok && linkUp(i.parent || n) ? 'up/up' : 'up/down') : 'administratively down/down'}]`); if ((i.ip6 || []).length) { lines.push(`    FE80::${idx}`); for (const x of i.ip6) lines.push(`    ${x.addr.toUpperCase()}`); } else lines.push('    unassigned'); }
        say(lines.join('\n'));
      }],
      [['user', 'priv'], 'show ipv6 route', () => {
        if (!routerOnly) return err('% Invalid input detected.');
        const lines = ['IPv6 Routing Table - default', 'Codes: C - Connected, L - Local, S - Static', ''];
        for (const [n, i] of Object.entries(c.interfaces)) { const ok = i.up && (!i.parent || (c.interfaces[i.parent].up && i.vlan != null)); if (!ok) continue; for (const x of i.ip6 || []) { lines.push(`C   ${fmt6(net6(parse6(x.addr), x.len)).toUpperCase()}/${x.len} [0/0]`, `     via ${ifLong(n)}, directly connected`, `L   ${x.addr.toUpperCase()}/128 [0/0]`, `     via ${ifLong(n)}, receive`); } }
        for (const r of c.routes6) lines.push(`S   ${r.net.toUpperCase()}/${r.len} [1/0]`, `     via ${r.nh.toUpperCase()}`);
        if (!c.v6routing) lines.push('', '% Note: ipv6 unicast-routing is off, so this router will not forward IPv6 packets.');
        say(lines.join('\n'));
      }],
      // Spanning tree
      [['config'], 'spanning-tree mode <word>', a => { if (!switchOnly) return err('% Invalid input detected.'); const m = a[0].toLowerCase(); if (!['pvst', 'rapid-pvst'].includes(m)) return err('% Invalid input detected. Modes in this lab: pvst, rapid-pvst'); c.stp.mode = m; }],
      [['config'], 'spanning-tree vlan <num> root primary', a => { if (!switchOnly) return err('% Invalid input detected.'); const t = sim.stp(a[0]); const rootPrio = t ? t.bid(t.root).prio - a[0] : 32768; c.stp.prio[a[0]] = t && t.root === devId ? Math.min(rootPrio, 24576) : rootPrio > 24576 ? 24576 : Math.max(0, rootPrio - 4096); say(`% VLAN ${a[0]} bridge priority set to ${c.stp.prio[a[0]]}`, 'sys'); }],
      [['config'], 'spanning-tree vlan <num> root secondary', a => { if (!switchOnly) return err('% Invalid input detected.'); c.stp.prio[a[0]] = 28672; say(`% VLAN ${a[0]} bridge priority set to 28672`, 'sys'); }],
      [['config'], 'spanning-tree vlan <num> priority <num>', a => { if (!switchOnly) return err('% Invalid input detected.'); if (a[1] % 4096 || a[1] > 61440) return err('% Bridge Priority must be in increments of 4096.\n% Allowed values are: 0 4096 8192 12288 16384 20480 24576 28672 32768 36864 40960 45056 49152 53248 57344 61440'); c.stp.prio[a[0]] = a[1]; }],
      [['config'], 'no spanning-tree vlan <num> priority', a => { if (switchOnly) delete c.stp.prio[a[0]]; }],
      [['if'], 'spanning-tree portfast', () => { if (switchOnly) iface().portfast = true; }],
      [['if'], 'spanning-tree bpduguard enable', () => { if (switchOnly) iface().bpduguard = true; }],
      [['user', 'priv'], 'show spanning-tree', () => showStp(1)],
      [['user', 'priv'], 'show spanning-tree vlan <num>', a => showStp(a[0])],
      // Port security
      [['if'], 'switchport port-security', () => psSet(ps => { ps.on = true; }, true)],
      [['if'], 'no switchport port-security', () => { if (switchOnly && iface().ps) iface().ps.on = false; }],
      [['if'], 'switchport port-security maximum <num>', a => psSet(ps => { if (a[0] < 1 || a[0] > 8192) return err('% Invalid maximum'); ps.max = a[0]; })],
      [['if'], 'switchport port-security mac-address sticky', () => psSet(ps => { ps.stickyOn = true; ps.sticky.push(...ps.dyn); ps.dyn = []; })],
      [['if'], 'switchport port-security violation <word>', a => psSet(ps => { const m = a[0].toLowerCase(); if (!['shutdown', 'restrict', 'protect'].includes(m)) return err('% Invalid input detected. Use shutdown, restrict or protect.'); ps.mode = m; })],
      [['user', 'priv'], 'show port-security interface <if>', a => showPs(a[0])],
      [['priv'], 'clear port-security sticky', () => { if (!switchOnly) return err('% Invalid input detected.'); for (const p of Object.values(c.ports)) if (p.ps) { p.ps.sticky = []; p.ps.dyn = []; } say('% Learned secure addresses cleared.', 'sys'); }],
      [['priv'], 'clear port-security all', () => { if (!switchOnly) return err('% Invalid input detected.'); for (const p of Object.values(c.ports)) if (p.ps) { p.ps.sticky = []; p.ps.dyn = []; } say('% Learned secure addresses cleared.', 'sys'); }],
      [['user', 'priv'], 'show port-security', () => {
        if (!switchOnly) return err('% Invalid input detected.');
        const rows = Object.entries(c.ports).filter(([, p]) => p.ps && p.ps.on);
        say(['Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action', '               (Count)       (Count)          (Count)', '---------------------------------------------------------------------------', ...rows.map(([n, p]) => `${ifLong(n).replace('FastEthernet', 'Fa').padEnd(13)}${String(p.ps.max).padEnd(15)}${String(p.ps.sticky.length + p.ps.dyn.length).padEnd(13)}${String(p.ps.violations || 0).padEnd(19)}${p.ps.mode[0].toUpperCase() + p.ps.mode.slice(1)}`)].join('\n'));
      }],
      [['user', 'priv'], 'show interfaces status', () => {
        if (!switchOnly) return err('% Invalid input detected.');
        say(['Port      Name               Status       Vlan       Duplex  Speed Type', ...Object.entries(c.ports).filter(([n]) => !/^po/.test(n)).map(([n, p]) => `${ifLong(n).replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi').padEnd(10)}${''.padEnd(19)}${(p.errdis ? 'err-disabled' : p.shut ? 'disabled' : linkUp(n) ? 'connected' : 'notconnect').padEnd(13)}${String(p.mode === 'trunk' ? 'trunk' : p.vlan).padEnd(11)}a-full  a-100 10/100BaseTX`)].join('\n'));
      }],
      [['if'], 'description <rest>', a => { if (routerOnly) iface().desc = a[0]; }],
      [['if'], 'switchport mode access', () => { if (!switchOnly) return err('% Invalid input detected.'); iface().mode = 'access'; }],
      [['if'], 'switchport mode trunk', () => { if (!switchOnly) return err('% Invalid input detected.'); iface().mode = 'trunk'; }],
      [['if'], 'switchport access vlan <num>', a => { if (!switchOnly) return err('% Invalid input detected.'); if (a[0] < 1 || a[0] > 4094) return err('% Bad VLAN list'); if (!c.vlans[a[0]]) { c.vlans[a[0]] = 'VLAN' + String(a[0]).padStart(4, '0'); say('% Access VLAN does not exist. Creating vlan ' + a[0], 'sys'); } iface().vlan = a[0]; }],
      [['config', 'vlan'], 'vlan <num>', a => { if (!switchOnly) return err('% Invalid input detected.'); if (a[0] < 2 || a[0] > 4094) return err('% Bad VLAN list'); c.vlans[a[0]] ??= 'VLAN' + String(a[0]).padStart(4, '0'); sh.mode = 'vlan'; sh.iface = a[0]; }],
      [['vlan'], 'name <word>', a => { c.vlans[sh.iface] = a[0]; }],
      [['config'], 'ip route <ip> <ip> <ip>', a => { if (!routerOnly) return err('% Invalid input detected.'); if (maskLen(a[1]) < 0) return err('% Inconsistent address and mask'); if (netOf(a[0], a[1]) !== ipToInt(a[0])) return err('% Inconsistent address and mask'); if (!c.routes.some(r => r.net === a[0] && r.mask === a[1] && r.nh === a[2])) c.routes.push({net: a[0], mask: a[1], nh: a[2]}); }],
      [['config'], 'no ip route <ip> <ip> <ip>', a => { const before = c.routes.length; c.routes = c.routes.filter(r => !(r.net === a[0] && r.mask === a[1] && r.nh === a[2])); if (before === c.routes.length) err('% No matching route to delete'); }],
      [['config'], 'router ospf <num>', a => { if (!routerOnly) return err('% Invalid input detected.'); c.ospf ??= {pid: a[0], networks: [], passive: [], rid: ''}; sh.mode = 'router'; }],
      [['router'], 'network <ip> <ip> area <num>', a => { if (!c.ospf.networks.some(n => n.addr === a[0] && n.wild === a[1] && n.area === a[2])) c.ospf.networks.push({addr: a[0], wild: a[1], area: a[2]}); if (a[2] !== 0) say('% Note: this lab uses area 0 only.', 'sys'); }],
      [['router'], 'router-id <ip>', a => { c.ospf.rid = a[0]; }],
      [['router'], 'passive-interface <if>', a => { if (!c.interfaces[a[0]]) return err('% Invalid interface'); if (!c.ospf.passive.includes(a[0])) c.ospf.passive.push(a[0]); }],
      [['config'], 'ip domain-name <word>', a => { c.domain = a[0].toLowerCase(); }],
      [['config'], 'ip domain name <word>', a => { c.domain = a[0].toLowerCase(); }],
      [['config'], 'crypto key generate rsa modulus <num>', a => genRsa(a[0])],
      [['config'], 'crypto key generate rsa general-keys modulus <num>', a => genRsa(a[0])],
      [['config'], 'username <word> secret <word>', a => { if (routerOnly) c.users[a[0]] = true; }],
      [['config'], 'username <word> password <word>', a => { if (routerOnly) { c.users[a[0]] = true; say('% Tip: "secret" stores a hashed password and is preferred.', 'sys'); } }],
      [['config'], 'ip ssh version <num>', () => {}],
      [['config'], 'line vty <num> <num>', () => { sh.mode = 'line'; }],
      [['config'], 'line console <num>', () => { sh.mode = 'line'; }],
      [['line'], 'transport input <word>', a => { if (!['ssh', 'telnet', 'all', 'none'].includes(a[0].toLowerCase())) return err('% Invalid input detected.'); c.vty.transport = a[0].toLowerCase(); }],
      [['line'], 'login local', () => { c.vty.loginLocal = true; }],
      [['line'], 'login', () => { c.vty.loginLocal = false; }],
      [['line'], 'password <word>', () => {}],
      // ACLs
      [['config'], 'access-list <num> <word> <rest>', a => addAcl(a[0], a[1], a[2])],
      [['config'], 'no access-list <num>', a => { if (routerOnly) delete c.acls[a[0]]; }],
      [['if'], 'ip access-group <num> <word>', a => { if (!routerOnly) return err('% Invalid input detected.'); const dir = a[1].toLowerCase(); if (!['in', 'out'].includes(dir)) return err('% Invalid input detected. Use in or out.'); iface()[dir === 'in' ? 'aclIn' : 'aclOut'] = a[0]; if (!c.acls[a[0]]) say(`% Note: access list ${a[0]} does not exist yet, so everything is still permitted.`, 'sys'); }],
      [['if'], 'no ip access-group <num> <word>', a => { if (routerOnly) iface()[a[1].toLowerCase() === 'in' ? 'aclIn' : 'aclOut'] = null; }],
      [['user', 'priv'], 'show access-lists', () => (routerOnly ? showAcl() : err('% Invalid input detected.'))],
      [['user', 'priv'], 'show ip access-lists', () => (routerOnly ? showAcl() : err('% Invalid input detected.'))],
      // NAT
      [['if'], 'ip nat inside', () => { if (routerOnly) iface().nat = 'inside'; }],
      [['if'], 'ip nat outside', () => { if (routerOnly) iface().nat = 'outside'; }],
      [['if'], 'no ip nat inside', () => { if (routerOnly) iface().nat = ''; }],
      [['if'], 'no ip nat outside', () => { if (routerOnly) iface().nat = ''; }],
      [['config'], 'ip nat inside source list <num> interface <if> overload', a => { if (!routerOnly || !c.interfaces[a[1]]) return err('% Invalid input detected.'); c.nat = {list: a[0], iface: a[1], overload: true}; }],
      [['config'], 'ip nat inside source list <num> interface <if>', a => { if (!routerOnly || !c.interfaces[a[1]]) return err('% Invalid input detected.'); c.nat = {list: a[0], iface: a[1], overload: false}; say('% Without "overload" only one inside host can use the address at a time. Add overload for PAT.', 'sys'); }],
      [['config'], 'no ip nat inside source list <num> interface <if> overload', () => { c.nat = null; }],
      [['user', 'priv'], 'show ip nat translations', () => {
        if (!routerOnly) return err('% Invalid input detected.');
        const rows = sim.natTable.filter(e => e.router === devId);
        if (!rows.length) return say('% No translations yet. Ping from an inside host to an outside address, then look again.', 'sys');
        say(['Pro  Inside global         Inside local          Outside local         Outside global', ...rows.map((e, k) => `icmp ${(e.global + ':' + (k + 1)).padEnd(22)}${(e.local + ':' + (k + 1)).padEnd(22)}${(e.dst + ':' + (k + 1)).padEnd(22)}${e.dst}:${k + 1}`)].join('\n'));
      }],
      [['config'], 'ip route <ip> <ip> <if>', a => { if (!routerOnly) return err('% Invalid input detected.'); if (!c.interfaces[a[2]]) return err('% Invalid interface'); if (maskLen(a[1]) < 0 || netOf(a[0], a[1]) !== ipToInt(a[0])) return err('% Inconsistent address and mask'); if (!c.routes.some(r => r.net === a[0] && r.mask === a[1] && r.exitIf === a[2])) c.routes.push({net: a[0], mask: a[1], nh: '', exitIf: a[2]}); }],
      [['config'], 'no ip route <ip> <ip>', a => { const before = c.routes.length; c.routes = c.routes.filter(r => !(r.net === a[0] && r.mask === a[1])); if (before === c.routes.length) err('% No matching route to delete'); }],
      // DHCP server
      [['config'], 'ip dhcp excluded-address <ip> <ip>', a => { if (routerOnly) c.dhcp.excluded.push([a[0], a[1]]); }],
      [['config'], 'ip dhcp excluded-address <ip>', a => { if (routerOnly) c.dhcp.excluded.push([a[0], a[0]]); }],
      [['config', 'dhcp'], 'ip dhcp pool <word>', a => { if (!routerOnly) return err('% Invalid input detected.'); c.dhcp.pools[a[0]] ??= {net: '', mask: '', gw: '', dns: ''}; sh.mode = 'dhcp'; sh.iface = a[0]; }],
      [['dhcp'], 'network <ip> <ip>', a => { if (maskLen(a[1]) < 1) return err('% Bad mask'); Object.assign(c.dhcp.pools[sh.iface], {net: intToIp(netOf(a[0], a[1])), mask: a[1]}); }],
      [['dhcp'], 'default-router <ip>', a => { c.dhcp.pools[sh.iface].gw = a[0]; }],
      [['dhcp'], 'dns-server <ip>', a => { c.dhcp.pools[sh.iface].dns = a[0]; }],
      [['dhcp'], 'domain-name <word>', () => {}],
      [['dhcp'], 'lease <rest>', () => {}],
      [['user', 'priv'], 'show ip dhcp binding', () => {
        if (!routerOnly) return err('% Invalid input detected.');
        const rows = Object.entries(c.dhcp.bindings);
        say(['Bindings from all pools not associated with VRF:', 'IP address      Client-ID/Hardware address   Lease expiration     Type', ...rows.map(([ip, pc]) => `${ip.padEnd(16)}${('0100.5079.66' + String(pc).replace(/\D/g, '').padStart(2, '0') + '.00').padEnd(29)}Infinite             Automatic`)].join('\n') + (rows.length ? '' : '\n% No bindings yet. Run "ipconfig /renew" on a PC.'));
      }],
      // EtherChannel and trunks
      [['config', 'if', 'router', 'vlan', 'line'], 'interface range <rest>', a => { if (!switchOnly && !routerOnly) return err('% Invalid input detected.'); const list = parseRange(a[0]); const pool = routerOnly ? c.interfaces : c.ports; if (!list || !list.every(k => pool[k])) return err('% Invalid interface range. Example: interface range g0/1 - 2'); sh.mode = 'if'; sh.ifaces = list; sh.iface = list[0]; }],
      [['if'], 'channel-group <num> mode <word>', a => setChannel(a[0], a[1])],
      [['if'], 'no channel-group', () => { if (switchOnly && iface()) iface().channel = null; }],
      [['if'], 'switchport trunk encapsulation dot1q', () => {}],
      [['if'], 'switchport trunk allowed vlan <rest>', () => {}],
      [['if'], 'switchport nonegotiate', () => {}],
      [['user', 'priv'], 'show etherchannel summary', () => (switchOnly ? showEther() : err('% Invalid input detected.'))],
      [['user', 'priv'], 'show interfaces trunk', () => (switchOnly ? showTrunk() : err('% Invalid input detected.'))]
    ];
    function genRsa(bits) {
      if (!routerOnly) return err('% Invalid input detected.');
      if (!c.domain) return err('% Please define a domain-name first.');
      if (bits < 360 || bits > 4096) return err('% Modulus size must be between 360 and 4096.');
      c.rsa = bits; say(`The name for the keys will be: ${c.hostname}.${c.domain}\n% Generating ${bits} bit RSA keys, keys will be non-exportable...\n[OK]`, 'ok');
    }

    function run(line) {
      const raw = String(line).trim();
      say(prompt() + ' ' + raw, 'in');
      if (!raw) return;
      sh.history.push(raw);
      let words = raw.split(/\s+/);
      if (d.type === 'pc') {
        const w0 = words[0].toLowerCase();
        const w1 = (words[1] || '').toLowerCase();
        if (w0 === 'ipconfig' && w1 === '/renew') return doRenew();
        if (w0 === 'ipconfig' && w1 === '/release') { for (const r of Object.values(sim.cfg)) if (r.dhcp && r.dhcp.bindings) for (const ip of Object.keys(r.dhcp.bindings)) if (r.dhcp.bindings[ip] === devId) delete r.dhcp.bindings[ip]; Object.assign(c, {ip: '', mask: '', gw: '', dns: ''}); return say('Ethernet adapter:\n   IPv4 Address. . . : (released)'); }
        if (w0 === 'ipconfig') return say(`Ethernet adapter:\n` + (c.ip6 ? `   IPv6 Address. . . : ${c.ip6}/${c.len6}\n   IPv6 Gateway. . . : ${c.gw6 || '(none)'}\n` : '') + `   IPv4 Address. . . : ${c.ip || (c.dhcp ? '(none — run ipconfig /renew)' : '(none)')}\n   Subnet Mask . . . : ${c.mask || '(none)'}\n   Default Gateway . : ${c.gw || '(none)'}` + (c.dns ? `\n   DNS Server. . . . : ${c.dns}` : ''));
        if (w0 === 'ping' && words[1]) { const r = sim.ping(devId, words[1]); say(`Pinging ${words[1]} with 32 bytes of data:\n` + (r.ok ? `Reply from ${words[1]}: bytes=32 time<1ms TTL=${255 - r.path.length}\n`.repeat(4) : 'Request timed out.\n'.repeat(4)) + `Packets: Sent = 4, Received = ${r.ok ? 4 : 0}, Lost = ${r.ok ? 0 : 4}`, r.ok ? 'ok' : 'err'); if (!r.ok) say('! ' + r.reason, 'sys'); return; }
        return err('PC commands: ipconfig, ipconfig /renew, ipconfig /release, ping <address>');
      }
      if (words[0].toLowerCase() === 'exit') { sh.mode = {user: 'user', priv: 'user', config: 'priv', if: 'config', router: 'config', vlan: 'config', line: 'config', dhcp: 'config'}[sh.mode]; return; }
      let mode = sh.mode;
      if (words[0].toLowerCase() === 'do' && !['user', 'priv'].includes(mode)) { words = words.slice(1); mode = 'priv'; }
      let partial = false;
      for (const [modes, pattern, fn] of cmds) {
        if (!modes.includes(mode)) continue;
        const m = tokenMatch(pattern, words);
        if (m && m.args) {
          const before = JSON.stringify(c);
          if (mode === 'if' && sh.mode === 'if' && sh.ifaces.length > 1 && !/^(interface|end|do)$/.test(pattern.split(' ')[0])) { const keep = sh.ifaces.slice(); for (const k of keep) { sh.iface = k; fn(m.args); } sh.iface = keep[0]; }
          else fn(m.args);
          // Any configuration change means the saved copy is out of date.
          if (!/^(copy|write|wr)\b/i.test(words[0]) && JSON.stringify({...c, saved: false}) !== JSON.stringify({...JSON.parse(before), saved: false})) c.saved = false;
          return;
        }
        if (m && m.partial) partial = true;
      }
      err(partial ? '% Incomplete command.' : (sh.mode === 'user' && /^(conf|configure|hostname|interface|int)/i.test(raw) ? '% Invalid input detected. (Type "enable" first.)' : '% Invalid input detected.'));
    }
    function complete(text) {
      const words = String(text).trimStart().split(/\s+/);
      const last = words.pop() || '';
      const options = new Set();
      for (const [modes, pattern] of cmds) {
        if (!modes.includes(sh.mode)) continue;
        const toks = pattern.split(' ');
        if (toks.length <= words.length) continue;
        if (words.length && !tokenMatch(toks.slice(0, words.length).join(' '), words)?.args) continue;
        const next = toks[words.length];
        if (!next.startsWith('<') && next.startsWith(last.toLowerCase())) options.add(next);
      }
      if (options.size === 1) return [...words, [...options][0]].join(' ') + ' ';
      return text;
    }
    return {run, prompt, complete, history: sh.history, get mode() { return sh.mode; }};
  }

  // ---------- UI state ----------
  let view = null, labId = '', session = null; // session: {sim, shells:{}, outputs:{}, selected, pingFrom, pingTo, pingResult, histIndex}
  const labStats = () => { if (typeof state === 'undefined') return {}; state.labs = state.labs && typeof state.labs === 'object' ? state.labs : {}; return state.labs; };
  const persist = () => { try { if (typeof save === 'function') save(); } catch (e) {} };
  const rerender = focus => { if (typeof render === 'function') render(); if (focus) setTimeout(() => { const el = document.getElementById(focus); el?.focus?.(); const log = document.getElementById('lab-log'); if (log) log.scrollTop = log.scrollHeight; }, 0); };

  function openLab(id) {
    const lab = LABS.find(x => x.id === id);
    if (!lab) return false;
    const stored = labStats()[id]?.cfg;
    let cfg = freshConfig(lab), restored = false;
    if (stored && typeof stored === 'object') { try { cfg = merge(cfg, stored); restored = true; } catch (e) { cfg = freshConfig(lab); } }
    const sim = makeSim(lab, cfg);
    session = {lab, sim, shells: {}, outputs: {}, selected: lab.devices.find(d => d.type === 'router' || d.type === 'switch').id, pingFrom: (lab.devices.find(d => d.type === 'pc') || lab.devices.find(d => d.type === 'router') || {}).id || '', pingTo: '', pingResult: null, histIndex: -1, hint: false, fix: false, celebrated: Boolean(labStats()[id]?.done) && objectiveDone(lab, sim), restored};
    const pcs = lab.devices.filter(d => d.type === 'pc');
    session.pingTo = lab.pingTo || lab.objectives.map(o => (/→\s*(\d+\.\d+\.\d+\.\d+)/.exec(o.hint) || [])[1]).find(Boolean) || (pcs[1] ? pcs[1].ip : '');
    view = 'lab'; labId = id;
    return true;
  }
  const objectiveDone = (lab, sim) => lab.objectives.every(o => { try { return Boolean(o.check(sim)); } catch (e) { return false; } });
  const storeCfg = () => { if (!session) return; const st = labStats(); st[session.lab.id] = {...(st[session.lab.id] || {}), cfg: clone(session.sim.cfg), at: Date.now()}; if (typeof state !== 'undefined') state.resume = {kind: 'lab', id: session.lab.id, at: Date.now()}; persist(); };
  const shellFor = id => {
    if (!session.shells[id]) { session.outputs[id] = []; session.shells[id] = makeShell(session.lab, session.sim, id, session.outputs[id]); if (session.restored) session.outputs[id].push({text: t('restored'), cls: 'sys'}); session.outputs[id].push({text: L(`Connected to ${id}. `, `${id}-এ যুক্ত। `) + (session.lab.devices.find(d => d.id === id).type === 'pc' ? 'ipconfig · ipconfig /renew · ping <address>' : 'enable → configure terminal'), cls: 'sys'}); }
    return session.shells[id];
  };
  const objectiveState = () => session.lab.objectives.map(o => { try { return Boolean(o.check(session.sim)); } catch (e) { return false; } });

  // ---------- rendering ----------
  const icon = d => d.type === 'router'
    ? `<circle r="24" class="dev-router"/><path d="M-12 -4h9l-3 -4M-12 -4l3 4M12 4h-9l3 4M12 4l-3 -4" class="dev-glyph"/>`
    : d.type === 'switch' ? `<rect x="-30" y="-16" width="60" height="32" rx="7" class="dev-switch"/><path d="M-16 -5h22l-4 -4M16 5h-22l4 4" class="dev-glyph"/>`
      : d.type === 'hub' ? `<rect x="-20" y="-10" width="40" height="20" rx="5" class="dev-hub"/><path d="M-11 0h22M-11 -3v6M0 -3v6M11 -3v6" class="dev-glyph"/>`
      : `<rect x="-20" y="-17" width="40" height="27" rx="4" class="dev-pc"/><path d="M-9 15h18M0 10v5" class="dev-glyph dark"/>`;
  function topology() {
    const {lab, sim} = session, pos = id => lab.devices.find(d => d.id === id);
    const pairCount = {}, pairIndex = {};
    const tree = lab.stp ? sim.stp(1) : null;
    const vertical = l => { const A = pos(l[0]), B = pos(l[2]); return Math.abs(B.x - A.x) < Math.abs(B.y - A.y) * 0.5; };
    const labelMode = d => { if (d.type === 'pc') return 'below'; if (d.type === 'hub') return 'side'; const mine = lab.links.filter(l => l[0] === d.id || l[2] === d.id); if (!mine.some(vertical)) return 'below'; return mine.every(vertical) ? 'side' : 'above'; };
    for (const [a, , b] of lab.links) { const k = [a, b].sort().join('|'); pairCount[k] = (pairCount[k] || 0) + 1; }
    const lines = lab.links.map(l => {
      const [a, ap, b, bp] = l, A = pos(a), B = pos(b), ok = sim.linkUp(l);
      const k = [a, b].sort().join('|'), n = pairCount[k], idx = (pairIndex[k] = (pairIndex[k] ?? -1) + 1);
      const off = n > 1 ? (idx - (n - 1) / 2) * 18 : 0, len = Math.hypot(B.x - A.x, B.y - A.y) || 1, ox = -(B.y - A.y) / len * off, oy = (B.x - A.x) / len * off;
      const x1 = A.x + ox, y1 = A.y + oy, x2 = B.x + ox, y2 = B.y + oy, at = f => [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f];
      const tag = (d, p) => { if (d.type !== 'switch') return null; const e = sim.eff(d.id, p); if (!e.up) return null; return e.mode === 'trunk' ? 'TRUNK' : `VLAN ${e.vlan}`; };
      const v = (tag(A, ap) === 'TRUNK' || tag(B, bp) === 'TRUNK') ? 'TRUNK' : (tag(A, ap) ?? tag(B, bp));
      const chan = (d, p) => d.type === 'switch' && sim.cfg[d.id].ports[p].channel;
      const [l1x, l1y] = at(0.22), [l2x, l2y] = at(0.78), [p1x, p1y] = at(0.3), [p2x, p2y] = at(0.7), [mx, my] = at(A.type === 'pc' ? 0.4 : B.type === 'pc' ? 0.6 : 0.5);
      const vert = vertical(l), lab_ = (x, y, cls, text) => vert ? `<text x="${x + 9}" y="${y + 4}" class="${cls} side">${text}</text>` : `<text x="${x}" y="${y - 8}" class="${cls}">${text}</text>`;
      const blk = (d, p) => Boolean(tree && d.type === 'switch' && tree.ports[d.id] && tree.ports[d.id][p] && tree.ports[d.id][p].state === 'BLK');
      const led = (d, p) => (!ok ? 'down' : blk(d, p) ? 'blk' : 'up');
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="link ${ok ? 'up' : 'down'} ${chan(A, ap) && ok ? 'bundle' : ''} ${ok && (blk(A, ap) || blk(B, bp)) ? 'stp-blk' : ''}"/><circle cx="${l1x}" cy="${l1y}" r="${blk(A, ap) ? 6 : 4}" class="led ${led(A, ap)}"/><circle cx="${l2x}" cy="${l2y}" r="${blk(B, bp) ? 6 : 4}" class="led ${led(B, bp)}"/>${lab_(p1x, p1y, 'port', h(ap === 'eth0' ? '' : ap.toUpperCase()))}${lab_(p2x, p2y, 'port', h(bp === 'eth0' ? '' : bp.toUpperCase()))}${v != null && (n === 1 || idx === n - 1) ? (vert ? `<text x="${mx + 9}" y="${my + 4}" class="vlan-tag side">${v}</text>` : `<text x="${mx}" y="${my + 16 + (n > 1 ? 6 : 0)}" class="vlan-tag">${v}${chan(A, ap) && ok ? ' · Po' + chan(A, ap).group : ''}</text>`) : ''}`;
    }).join('');
    const nodes = lab.devices.map(d => { const c = sim.cfg[d.id]; const ips = d.type === 'pc' ? (lab.v6 ? [c.ip6 ? `${c.ip6}/${c.len6}` : ''] : [c.ip || (c.dhcp ? 'DHCP…' : '')]) : d.type === 'router' ? Object.entries(c.interfaces).flatMap(([n, i]) => [...(i.ip ? [`${n.toUpperCase()} ${i.ip}/${maskLen(i.mask)}`] : []), ...(lab.v6 ? (i.ip6 || []).map(x => `${n.toUpperCase()} ${x.addr}/${x.len}`) : [])]) : tree && tree.root === d.id ? ['ROOT'] : []; const mode = labelMode(d), side = mode === 'side', sx = d.type === 'switch' ? 38 : 32, top = d.type === 'switch' ? -24 : -32; return `<g class="dev ${session.selected === d.id ? 'selected' : ''}" transform="translate(${d.x} ${d.y})" data-lab="select" data-value="${d.id}" role="button" tabindex="0" aria-label="${h(c.hostname || d.id)}">${icon(d)}${mode === 'above' ? `${ips.map((x, i) => `<text y="${top - 14 * (ips.length - i)}" class="dev-ip">${h(x)}</text>`).join('')}<text y="${top}" class="dev-name">${h(c.hostname)}</text>` : side ? `<text x="${sx}" y="${ips.length ? -2 : 5}" class="dev-name side">${h(c.hostname)}</text>${ips.map((x, i) => `<text x="${sx}" y="${12 + 13 * i}" class="dev-ip side">${h(x)}</text>`).join('')}` : `<text y="${d.type === 'switch' ? 32 : 40}" class="dev-name">${h(d.type === 'pc' ? d.id : c.hostname)}</text>${ips.map((x, i) => `<text y="${(d.type === 'switch' ? 32 : 40) + 14 * (i + 1)}" class="dev-ip">${h(x)}</text>`).join('')}`}</g>`; }).join('');
    return `<div class="topo-wrap"><svg class="topo" viewBox="0 0 620 ${lab.height || 290}" role="img" aria-label="Topology">${lines}${nodes}<circle r="7" class="packet" id="lab-packet" opacity="0"/></svg></div>`;
  }

  function renderList() {
    const st = labStats(), doneCount = LABS.filter(l => st[l.id]?.done).length;
    return `<section class="card"><button class="back-link" data-lab="close">${t('back')}</button><h2>${t('labsTitle')}</h2><p class="muted">${t('labsIntro')}</p>
      <div class="tool-stats"><div class="tool-stat"><strong>${doneCount}/${LABS.length}</strong><span>${t('labsDone')}</span></div></div>
      ${[['build', LABS.filter(l => l.kind !== 'fix')], ['fixSection', LABS.filter(l => l.kind === 'fix')]].map(([head, list]) => `<h3 class="lab-group">${t(head)}</h3><div class="lab-list">${list.map(lab => { const s = st[lab.id], i = LABS.indexOf(lab); return `<button class="lab-item ${s?.done ? 'is-done' : ''} ${lab.kind === 'fix' ? 'is-fix' : ''}" data-lab="open" data-value="${lab.id}"><span class="lab-num">${s?.done ? '✓' : lab.kind === 'fix' ? '🔧' : i + 1}</span><span class="lab-text"><strong>${h(L(...lab.title))}</strong><span>${h(t('level')[lab.level || 0])} · ${lab.objectives.length} ${t('objectivesShort')}${s?.done ? ' · ' + t('completed') : s?.cfg ? ' · ' + t('inProgress') : ''}</span></span><span class="tool-go" aria-hidden="true">›</span></button>`; }).join('')}</div>`).join('')}</section>`;
  }

  function renderLab() {
    const {lab} = session, done = objectiveState(), all = done.every(Boolean);
    const shell = shellFor(session.selected), out = session.outputs[session.selected];
    const next = lab.objectives.find((o, i) => !done[i]);
    const targets = [...new Set(lab.devices.flatMap(d => d.type === 'pc' ? [session.sim.cfg[d.id].ip, session.sim.cfg[d.id].ip6].filter(Boolean) : d.type === 'router' ? Object.values(session.sim.cfg[d.id].interfaces).flatMap(i => [i.ip, ...(i.ip6 || []).map(x => x.addr)]).filter(Boolean) : []))];
    const pr = session.pingResult;
    return `<section class="card lab-card"><div class="row between wrap"><button class="back-link" data-lab="list">${t('backLabs')}</button><span class="pill">${done.filter(Boolean).length}/${done.length}</span></div>
      <h2>${h(L(...lab.title))}</h2>${lab.kind === 'fix' ? `<span class="pill sun lab-fix-tag">🔧 ${t('fixTag')}</span>` : ''}<p class="muted">${h(L(...lab.brief))}</p>
      ${all ? `<div class="lab-done"><span aria-hidden="true">🏆</span><div><strong>${t('done')}</strong><span>${t('doneText')}</span></div></div>` : ''}
      <div class="lab-grid"><div class="lab-left">${topology()}
        <div class="lab-objectives"><h3>${t('objectives')}</h3><ol>${lab.objectives.map((o, i) => `<li class="${done[i] ? 'met' : ''}"><span class="obj-check" aria-hidden="true">${done[i] ? '✓' : ''}</span><span>${h(L(o.en, o.bn))}</span></li>`).join('')}</ol>
        <div class="row wrap lab-buttons"><button class="plain small-btn" data-lab="hint">💡 ${t('hint')}</button><button class="plain small-btn" data-lab="reset">↺ ${t('reset')}</button></div>
        ${session.hint ? `<div class="tool-feedback info">${!next ? `<strong>${t('nextHint')}:</strong> ${t('allDoneHint')}` : next.diag ? `<strong>${t('diagnose')}:</strong><p>${h(L(...next.diag))}</p>${session.fix ? `<strong>${t('fixLabel')}:</strong><pre class="lab-hint">${h(next.hint)}</pre>` : ''}<button class="linkish" data-lab="fix">${session.fix ? t('hideFix') : t('showFix')}</button>` : `<strong>${t('nextHint')}:</strong><pre class="lab-hint">${h(next.hint)}</pre>`}</div>` : ''}</div>
        ${lab.noPing ? '' : `<div class="lab-ping"><h3>${t('pingTest')}</h3><div class="row wrap"><label>${t('from')} <select id="lab-ping-from">${lab.devices.filter(d => d.type === 'pc' || d.type === 'router').map(d => `<option value="${d.id}" ${session.pingFrom === d.id ? 'selected' : ''}>${h(session.sim.cfg[d.id].hostname || d.id)}</option>`).join('')}</select></label><label>${t('to')} <input id="lab-ping-to" list="lab-targets" value="${h(session.pingTo)}" inputmode="${lab.v6 ? 'text' : 'decimal'}" autocomplete="off" autocapitalize="off" spellcheck="false"></label><datalist id="lab-targets">${targets.map(x => `<option value="${x}">`).join('')}</datalist><button class="primary small-btn" data-lab="ping">${t('ping')}</button></div>
        ${pr ? `<div class="tool-feedback ${pr.ok ? 'good' : 'bad'}" role="status"><strong>${pr.ok ? '✓ ' + t('success') : '✗ ' + t('failure')}</strong> <span class="muted">${t('path')}: ${pr.path.map(id => h(session.sim.cfg[id].hostname || id)).join(' → ')}</span>${pr.ok ? '' : `<p>${h(pr.reason)}</p>`}</div>` : ''}</div>`}</div>
      <div class="lab-right"><h3>${t('console')} · ${h(session.sim.cfg[session.selected].hostname || session.selected)}</h3><div class="dev-tabs">${lab.devices.filter(d => d.type !== 'hub').map(d => `<button type="button" class="chip ${session.selected === d.id ? 'on' : ''}" data-lab="select" data-value="${d.id}">${h(session.sim.cfg[d.id].hostname || d.id)}</button>`).join('')}</div>
        <div class="lab-term"><div class="lab-log" id="lab-log" aria-live="polite">${out.map(l => `<div class="ln ${l.cls}">${h(l.text)}</div>`).join('')}</div>
        <form id="lab-form" class="lab-line" autocomplete="off"><span class="term-prompt">${h(shell.prompt())}</span><input id="lab-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="${t('console')}"></form></div>
        <p class="subtle">${t('clickDevice')} ${t('commandsTip')}</p></div></div></section>`;
  }

  function render_() { return view === 'list' ? renderList() : view === 'lab' ? renderLab() : ''; }

  function animatePacket(path) {
    const svg = document.querySelector('.topo'), dot = document.getElementById('lab-packet');
    if (!svg || !dot || !path || path.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const pts = path.map(id => session.lab.devices.find(d => d.id === id)).map(d => [d.x, d.y]);
    let seg = 0, start = null; dot.setAttribute('opacity', '1');
    const step = ts => {
      start ??= ts; const p = Math.min(1, (ts - start) / 420);
      const [x1, y1] = pts[seg], [x2, y2] = pts[seg + 1];
      dot.setAttribute('cx', x1 + (x2 - x1) * p); dot.setAttribute('cy', y1 + (y2 - y1) * p);
      if (p < 1) return requestAnimationFrame(step);
      seg++; start = null;
      if (seg < pts.length - 1) requestAnimationFrame(step); else setTimeout(() => dot.setAttribute('opacity', '0'), 250);
    };
    requestAnimationFrame(step);
  }

  function afterChange() {
    while (session.sim.events.length) { const e = session.sim.events.shift(); shellFor(e.dev); session.outputs[e.dev].push({text: e.text, cls: 'err'}); storeCfg(); }
    const done = objectiveState();
    if (done.every(Boolean) && !session.celebrated) {
      session.celebrated = true;
      const st = labStats();
      if (!st[session.lab.id]?.done) { st[session.lab.id] = {...(st[session.lab.id] || {}), done: true, date: new Date().toISOString().slice(0, 10)}; persist(); window.CCNA_GAMIFY?.celebrate?.(L('Lab complete!', 'ল্যাব সম্পূর্ণ!')); }
    }
  }

  // ---------- events ----------
  document.addEventListener('click', event => {
    const el = event.target.closest?.('[data-lab]');
    if (!el) return;
    const a = el.dataset.lab, v = el.dataset.value;
    if (a === 'open-list' || a === 'list') { view = 'list'; session = null; rerender(); window.scrollTo?.(0, 0); }
    else if (a === 'close') { view = null; session = null; rerender(); window.scrollTo?.(0, 0); }
    else if (a === 'open') { openLab(v); rerender('lab-input'); window.scrollTo?.(0, 0); }
    else if (a === 'select') { const dv = session.lab.devices.find(d => d.id === v); if (!dv || dv.type === 'hub') return; session.selected = v; session.histIndex = -1; if (dv.type !== 'switch') session.pingFrom = v; rerender('lab-input'); }
    else if (a === 'hint') { session.hint = !session.hint; session.fix = false; rerender(); }
    else if (a === 'fix') { session.fix = !session.fix; rerender(); }
    else if (a === 'reset') {
      const doReset = () => { const st = labStats(); if (st[session.lab.id]) { delete st[session.lab.id].cfg; persist(); } openLab(session.lab.id); rerender('lab-input'); };
      if (typeof askConfirm === 'function') askConfirm(t('resetConfirm'), doReset, {danger: true}); else doReset();
    } else if (a === 'ping') {
      session.pingFrom = document.getElementById('lab-ping-from')?.value || session.pingFrom;
      session.pingTo = (document.getElementById('lab-ping-to')?.value || '').trim();
      session.pingResult = session.sim.ping(session.pingFrom, session.pingTo);
      afterChange(); rerender(); animatePacket(session.pingResult.path);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.target?.id === 'lab-input') {
      const shell = shellFor(session.selected), hist = shell.history;
      if (event.key === 'ArrowUp' && hist.length) { event.preventDefault(); session.histIndex = session.histIndex < 0 ? hist.length - 1 : Math.max(0, session.histIndex - 1); event.target.value = hist[session.histIndex]; }
      else if (event.key === 'ArrowDown' && hist.length) { event.preventDefault(); session.histIndex = session.histIndex < 0 ? -1 : session.histIndex + 1; if (session.histIndex >= hist.length) session.histIndex = -1; event.target.value = session.histIndex < 0 ? '' : hist[session.histIndex]; }
      else if (event.key === 'Tab') { event.preventDefault(); event.target.value = shell.complete(event.target.value); }
      return;
    }
    if (event.target?.id === 'lab-ping-to' && event.key === 'Enter') { event.preventDefault(); document.querySelector('[data-lab="ping"]')?.click(); return; }
    if (view === 'lab' && session && (event.key === 'Enter' || event.key === ' ') && event.target?.closest?.('g.dev')) { event.preventDefault(); event.target.closest('g.dev').dispatchEvent(new MouseEvent('click', {bubbles: true})); }
  });
  document.addEventListener('submit', event => {
    if (event.target.id !== 'lab-form') return;
    event.preventDefault();
    const input = document.getElementById('lab-input');
    shellFor(session.selected).run(input.value);
    session.histIndex = -1;
    storeCfg();
    afterChange();
    rerender('lab-input');
  });

  window.CCNA_LABS = {
    active: () => Boolean(view), render: render_, reset: () => { view = null; session = null; },
    open: () => { view = 'list'; },
    openLab: id => openLab(id),
    all: () => LABS.map(l => ({id: l.id, title: l.title, topic: l.topic, level: l.level || 0, kind: l.kind || 'build', objectives: l.objectives.length, done: Boolean(labStats()[l.id]?.done), started: Boolean(labStats()[l.id]?.cfg), at: labStats()[l.id]?.at || 0})),
    progress: id => { const lab = LABS.find(x => x.id === id), stored = labStats()[id]?.cfg; if (!lab) return null; const sim = makeSim(lab, stored ? merge(freshConfig(lab), stored) : freshConfig(lab)); return {met: lab.objectives.filter(o => { try { return o.check(sim); } catch (e) { return false; } }).length, total: lab.objectives.length}; },
    count: () => LABS.length, doneCount: () => LABS.filter(l => labStats()[l.id]?.done).length,
    _test: {LABS, freshConfig, makeSim, makeShell}
  };
})();
