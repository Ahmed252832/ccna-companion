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
      level: ['Beginner', 'Beginner', 'Intermediate', 'Intermediate', 'Intermediate'], objectivesShort: 'objectives', commandsTip: 'Tip: ↑ ↓ repeat earlier commands, Tab completes a keyword.'
    },
    bn: {
      labsTitle: 'নেটওয়ার্ক ল্যাব', labsIntro: 'আসলের মতো রাউটার আর সুইচ কনফিগার করো, তারপর ping দিয়ে পরীক্ষা করো।',
      back: '← প্র্যাকটিসে ফিরে যাও', backLabs: '← সব ল্যাব', objectives: 'লক্ষ্য', console: 'কনসোল', clickDevice: 'কনসোল খুলতে একটি ডিভাইসে ট্যাপ করো।',
      pingTest: 'Ping পরীক্ষা', from: 'থেকে', to: 'পর্যন্ত', ping: 'Ping', hint: 'ইঙ্গিত', reset: 'ল্যাব রিসেট', resetConfirm: 'ল্যাবটি রিসেট করবে? এর কনফিগারেশন মুছে যাবে।',
      done: 'ল্যাব সম্পূর্ণ!', doneText: 'সব লক্ষ্য পূরণ হয়েছে।', completed: 'সম্পূর্ণ', start: 'শুরু করো', continueLab: 'চালিয়ে যাও', labsDone: 'ল্যাব সম্পূর্ণ',
      nextHint: 'এরপর এটা চেষ্টা করো', allDoneHint: 'সব লক্ষ্য পূরণ হয়েছে।', success: 'Ping সফল', failure: 'Ping ব্যর্থ', path: 'পথ',
      level: ['শুরু', 'শুরু', 'মাঝারি', 'মাঝারি', 'মাঝারি'], objectivesShort: 'লক্ষ্য', commandsTip: 'টিপ: ↑ ↓ দিয়ে আগের কমান্ড, Tab দিয়ে কীওয়ার্ড পূরণ।'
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
  const IF_ALIASES = [['gigabitethernet', ['g', 'gi', 'gig', 'giga', 'gigabit', 'gigabitethernet']], ['fastethernet', ['f', 'fa', 'fast', 'fastethernet']], ['serial', ['s', 'se', 'ser', 'serial']], ['loopback', ['lo', 'loop', 'loopback']]];
  const SHORT = {gigabitethernet: 'g', fastethernet: 'fa', serial: 's', loopback: 'lo'};
  function ifKey(text) {
    const m = /^([a-z-]+)\s*(\d+(?:\/\d+)*)$/.exec(String(text).toLowerCase());
    if (!m) return '';
    const hit = IF_ALIASES.find(([, a]) => a.includes(m[1]));
    return hit ? SHORT[hit[0]] + m[2] : '';
  }
  const ifLong = key => key.replace(/^g(?=\d)/, 'GigabitEthernet').replace(/^fa(?=\d)/, 'FastEthernet').replace(/^s(?=\d)/, 'Serial').replace(/^lo(?=\d)/, 'Loopback');

  // ---------- labs ----------
  const R = (id, x, y, ifaces, pre = {}) => ({id, type: 'router', x, y, ifaces, pre});
  const S = (id, x, y, ports, pre = {}) => ({id, type: 'switch', x, y, ports, pre});
  const P = (id, x, y, ip, mask, gw) => ({id, type: 'pc', x, y, ip, mask, gw});
  const twoRouterPre = (r1, r2) => ({
    R1: {hostname: 'R1', interfaces: {'g0/0': {ip: '192.168.1.1', mask: '255.255.255.0', up: true}, 'g0/1': {ip: '10.0.0.1', mask: '255.255.255.252', up: true}}, ...r1},
    R2: {hostname: 'R2', interfaces: {'g0/0': {ip: '192.168.2.1', mask: '255.255.255.0', up: true}, 'g0/1': {ip: '10.0.0.2', mask: '255.255.255.252', up: true}}, ...r2}
  });
  const twoRouterDevices = pre => [P('PC1', 70, 150, '192.168.1.10', '255.255.255.0', '192.168.1.1'), R('R1', 230, 150, ['g0/0', 'g0/1'], pre.R1), R('R2', 390, 150, ['g0/0', 'g0/1'], pre.R2), P('PC2', 550, 150, '192.168.2.10', '255.255.255.0', '192.168.2.1')];
  const twoRouterLinks = [['PC1', 'eth0', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 'g0/0', 'PC2', 'eth0']];

  const LABS = [
    {
      id: 'first-link', title: ['Bring up your first router link', 'প্রথম রাউটার লিংক চালু করো'],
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
      id: 'vlans', title: ['Separate departments with VLANs', 'VLAN দিয়ে বিভাগ আলাদা করো'],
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
      id: 'static', title: ['Connect two LANs with static routes', 'Static route দিয়ে দুটি LAN যুক্ত করো'],
      brief: ['R1 and R2 are addressed and up, but each router only knows its own networks. Add static routes so PC1 and PC2 can talk.', 'R1 আর R2-এর ঠিকানা দেওয়া ও চালু, কিন্তু প্রতিটি রাউটার শুধু নিজের নেটওয়ার্ক চেনে। Static route দাও, যাতে PC1 আর PC2 যোগাযোগ করতে পারে।'],
      devices: twoRouterDevices(twoRouterPre({}, {})), links: twoRouterLinks,
      objectives: [
        {en: 'R1 has a route to 192.168.2.0/24', bn: 'R1-এ 192.168.2.0/24-এর রাউট আছে', hint: 'On R1:\nenable\nconf t\nip route 192.168.2.0 255.255.255.0 10.0.0.2', check: s => s.routeFor('R1', '192.168.2.10')},
        {en: 'R2 has a route to 192.168.1.0/24', bn: 'R2-এ 192.168.1.0/24-এর রাউট আছে', hint: 'On R2:\nenable\nconf t\nip route 192.168.1.0 255.255.255.0 10.0.0.1', check: s => s.routeFor('R2', '192.168.1.10')},
        {en: 'PC1 can ping PC2', bn: 'PC1 থেকে PC2-তে ping হয়', hint: 'Ping test: PC1 → 192.168.2.10. Both directions need a route.', check: s => s.ping('PC1', '192.168.2.10').ok}
      ]
    },
    {
      id: 'ospf', title: ['Let OSPF find the routes', 'OSPF দিয়ে রাউট খুঁজে দাও'],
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
      id: 'ssh', title: ['Lock down remote access with SSH', 'SSH দিয়ে রিমোট অ্যাক্সেস সুরক্ষিত করো'],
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
    }
  ];

  // ---------- simulation ----------
  function freshConfig(lab) {
    const cfg = {};
    for (const d of lab.devices) {
      if (d.type === 'router') {
        const interfaces = {};
        for (const i of d.ifaces) interfaces[i] = Object.assign({ip: '', mask: '', up: false, desc: ''}, (d.pre.interfaces || {})[i] || {});
        cfg[d.id] = {hostname: d.pre.hostname || 'Router', enableSecret: '', interfaces, routes: [], ospf: null, domain: '', rsa: 0, users: {}, vty: {transport: 'all', loginLocal: false}, saved: false};
      } else if (d.type === 'switch') {
        const ports = {};
        for (const p of d.ports) ports[p] = {mode: 'dynamic', vlan: 1};
        cfg[d.id] = {hostname: d.pre.hostname || 'Switch', vlans: {1: 'default'}, ports, saved: false};
      } else cfg[d.id] = {hostname: d.id, ip: d.ip, mask: d.mask, gw: d.gw};
    }
    return cfg;
  }

  function makeSim(lab, cfg) {
    const dev = id => lab.devices.find(d => d.id === id);
    // Every layer-3 interface (router ports with an address, PCs).
    const l3 = () => {
      const out = [];
      for (const d of lab.devices) {
        if (d.type === 'pc') out.push({dev: d.id, port: 'eth0', ip: d.ip, mask: d.mask, up: true});
        if (d.type === 'router') for (const [name, i] of Object.entries(cfg[d.id].interfaces)) if (i.ip && i.up) out.push({dev: d.id, port: name, ip: i.ip, mask: i.mask, up: true});
      }
      return out;
    };
    // Layer-2 segments: a union-find over interface endpoints and switch VLANs.
    function segments() {
      const parent = {};
      const find = x => { parent[x] ??= x; while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
      const union = (a, b) => { parent[find(a)] = find(b); };
      const endUp = (id, port) => { const d = dev(id); if (d.type === 'router') return cfg[id].interfaces[port].up; return true; };
      const node = (id, port) => { const d = dev(id); if (d.type === 'switch') { const p = cfg[id].ports[port]; return p.mode === 'trunk' ? `${id}:trunk` : `${id}:vlan${p.vlan}`; } return `${id}:${port}`; };
      for (const [a, ap, b, bp] of lab.links) {
        if (!endUp(a, ap) || !endUp(b, bp)) continue;
        union(node(a, ap), node(b, bp));
      }
      // A trunk joins every VLAN of its switch (single-switch labs never need more).
      for (const d of lab.devices.filter(x => x.type === 'switch')) if (Object.values(cfg[d.id].ports).some(p => p.mode === 'trunk')) for (const v of Object.keys(cfg[d.id].vlans)) union(`${d.id}:trunk`, `${d.id}:vlan${v}`);
      return (id, port) => find(node(id, port));
    }
    const owner = (ip, seg, segOf) => l3().find(x => x.ip === ip && segOf(x.dev, x.port) === seg);

    function ospfCovers(rid, port) {
      const o = cfg[rid].ospf, i = cfg[rid].interfaces[port];
      if (!o || !i || !i.ip || !i.up) return false;
      return o.networks.some(n => ((ipToInt(i.ip) & ~ipToInt(n.wild)) >>> 0) === ((ipToInt(n.addr) & ~ipToInt(n.wild)) >>> 0) && n.area === 0);
    }
    function neighbors(rid, segOf) {
      const out = [];
      for (const [port, i] of Object.entries(cfg[rid].interfaces)) {
        if (!ospfCovers(rid, port) || cfg[rid].ospf.passive.includes(port)) continue;
        const seg = segOf(rid, port);
        for (const other of lab.devices.filter(d => d.type === 'router' && d.id !== rid)) {
          for (const [op, oi] of Object.entries(cfg[other.id].interfaces)) {
            if (segOf(other.id, op) === seg && ospfCovers(other.id, op) && !cfg[other.id].ospf.passive.includes(op) && sameNet(i.ip, oi.ip, i.mask)) out.push({router: other.id, ip: oi.ip, port});
          }
        }
      }
      return out;
    }
    function learned(rid) {
      const segOf = segments();
      if (!cfg[rid].ospf) return [];
      const own = new Set(Object.values(cfg[rid].interfaces).filter(i => i.ip && i.up).map(i => intToIp(netOf(i.ip, i.mask)) + '/' + i.mask));
      const firstHop = {}, queue = [];
      for (const n of neighbors(rid, segOf)) if (!firstHop[n.router]) { firstHop[n.router] = n.ip; queue.push(n.router); }
      for (let k = 0; k < queue.length; k++) for (const n of neighbors(queue[k], segOf)) if (n.router !== rid && !firstHop[n.router]) { firstHop[n.router] = firstHop[queue[k]]; queue.push(n.router); }
      const routes = [];
      for (const r of queue) for (const [port, i] of Object.entries(cfg[r].interfaces)) {
        if (!ospfCovers(r, port)) continue;
        const key = intToIp(netOf(i.ip, i.mask)) + '/' + i.mask;
        if (own.has(key) || routes.some(x => x.key === key)) continue;
        routes.push({key, net: intToIp(netOf(i.ip, i.mask)), mask: i.mask, nh: firstHop[r], via: r});
      }
      return routes;
    }
    function lookup(rid, ip) {
      const c = cfg[rid], candidates = [];
      for (const [port, i] of Object.entries(c.interfaces)) if (i.ip && i.up && sameNet(i.ip, ip, i.mask)) candidates.push({len: maskLen(i.mask), kind: 'C', port});
      for (const r of c.routes) if (sameNet(r.net, ip, r.mask)) candidates.push({len: maskLen(r.mask), kind: 'S', nh: r.nh});
      for (const r of learned(rid)) if (sameNet(r.net, ip, r.mask)) candidates.push({len: maskLen(r.mask), kind: 'O', nh: r.nh});
      candidates.sort((a, b) => b.len - a.len || 'CSO'.indexOf(a.kind) - 'CSO'.indexOf(b.kind));
      return candidates[0] || null;
    }
    // Follow a packet from a device towards an IP. Returns {ok, path, reason}.
    function forward(fromId, dstIp) {
      const segOf = segments(), path = [fromId], name = id => cfg[id].hostname || id;
      const d0 = dev(fromId);
      let at = fromId, guard = 0;
      if (d0.type === 'pc') {
        const me = cfg[fromId];
        let nh = dstIp;
        if (!sameNet(me.ip, dstIp, me.mask)) {
          if (!me.gw) return {ok: false, path, reason: L(`${fromId} has no default gateway, so it can't reach other networks.`, `${fromId}-এ ডিফল্ট গেটওয়ে নেই, তাই অন্য নেটওয়ার্কে যেতে পারে না।`)};
          nh = me.gw;
        }
        const o = owner(nh, segOf(fromId, 'eth0'), segOf);
        if (!o) return {ok: false, path, reason: nh === dstIp ? L(`Nothing on ${fromId}'s LAN answers at ${dstIp}. Check cabling, VLANs and that the interface is up.`, `${fromId}-এর LAN-এ ${dstIp}-এ কেউ সাড়া দিচ্ছে না। কেবল, VLAN আর ইন্টারফেস চালু কিনা দেখো।`) : L(`${fromId} can't reach its gateway ${nh}. Is the router interface addressed and up?`, `${fromId} তার গেটওয়ে ${nh}-এ পৌঁছাতে পারছে না। রাউটারের ইন্টারফেসে ঠিকানা আছে আর চালু তো?`)};
        path.push(o.dev);
        if (o.ip === dstIp) return {ok: true, path};
        at = o.dev;
      }
      while (guard++ < 10) {
        const c = cfg[at];
        if (Object.values(c.interfaces).some(i => i.ip === dstIp && i.up)) return {ok: true, path};
        const route = lookup(at, dstIp);
        if (!route) return {ok: false, path, reason: L(`${name(at)} has no route to ${dstIp}. Add a static route or run a routing protocol.`, `${name(at)}-এ ${dstIp}-এ যাওয়ার কোনো রাউট নেই। Static route দাও বা রাউটিং প্রোটোকল চালাও।`)};
        if (route.kind === 'C') {
          const o = owner(dstIp, segOf(at, route.port), segOf);
          if (!o) return {ok: false, path, reason: L(`${name(at)} is connected to that network, but nothing answers at ${dstIp}.`, `${name(at)} ওই নেটওয়ার্কে যুক্ত, কিন্তু ${dstIp}-এ কেউ সাড়া দিচ্ছে না।`)};
          path.push(o.dev);
          return {ok: true, path};
        }
        const conn = Object.entries(c.interfaces).find(([, i]) => i.ip && i.up && sameNet(i.ip, route.nh, i.mask));
        const o = conn && owner(route.nh, segOf(at, conn[0]), segOf);
        if (!o || dev(o.dev).type !== 'router') return {ok: false, path, reason: L(`${name(at)} sends traffic for ${dstIp} to ${route.nh}, but that next hop isn't reachable.`, `${name(at)} ${dstIp}-এর ট্রাফিক ${route.nh}-এ পাঠায়, কিন্তু ওই next hop-এ পৌঁছানো যায় না।`)};
        path.push(o.dev);
        at = o.dev;
      }
      return {ok: false, path, reason: L('The packet looped between routers. Check the static routes.', 'প্যাকেট রাউটারগুলোর মধ্যে ঘুরছে। Static route দেখো।')};
    }
    const ipOf = id => { const d = dev(id); return d.type === 'pc' ? d.ip : (Object.values(cfg[id].interfaces).find(i => i.ip && i.up) || {}).ip; };
    function ping(fromId, dstIp) {
      if (!isIp(dstIp)) return {ok: false, path: [fromId], reason: L('Enter a valid IPv4 address.', 'সঠিক IPv4 ঠিকানা দাও।')};
      const go = forward(fromId, dstIp);
      if (!go.ok) return go;
      const target = go.path[go.path.length - 1];
      const srcIp = dev(fromId).type === 'pc' ? cfg[fromId].ip : (() => { const r = lookup(fromId, dstIp); if (r && r.kind === 'C') return cfg[fromId].interfaces[r.port].ip; const conn = r && Object.values(cfg[fromId].interfaces).find(i => i.ip && i.up && sameNet(i.ip, r.nh, i.mask)); return conn ? conn.ip : ipOf(fromId); })();
      if (target === fromId) return go;
      const back = forward(target, srcIp);
      if (!back.ok) return {ok: false, path: go.path, reason: L(`The request reached ${cfg[target].hostname || target}, but the reply can't get back: `, `অনুরোধ ${cfg[target].hostname || target}-এ পৌঁছেছে, কিন্তু উত্তর ফিরতে পারছে না: `) + back.reason};
      return go;
    }
    const routeFor = (rid, ip) => { const r = lookup(rid, ip); return Boolean(r && r.kind !== 'C'); };
    return {cfg, ping, learned, routeFor, ospfOn: ospfCovers, lookup};
  }

  // ---------- IOS-like shell ----------
  const PROMPTS = {user: '>', priv: '#', config: '(config)#', if: '(config-if)#', router: '(config-router)#', vlan: '(config-vlan)#', line: '(config-line)#'};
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
    const sh = {mode: 'user', iface: '', history: []};
    const say = (text, cls = '') => out.push({text, cls});
    const err = msg => say(msg, 'err');
    const routerOnly = d.type === 'router', switchOnly = d.type === 'switch';
    const prompt = () => `${c.hostname}${PROMPTS[sh.mode]}`;
    const iface = () => (routerOnly ? c.interfaces[sh.iface] : c.ports[sh.iface]);

    const showIpIntBrief = () => {
      const rows = [['Interface', 'IP-Address', 'OK?', 'Method', 'Status', 'Protocol']];
      if (routerOnly) for (const [n, i] of Object.entries(c.interfaces)) rows.push([ifLong(n), i.ip || 'unassigned', 'YES', i.ip ? 'manual' : 'unset', i.up ? 'up' : 'administratively down', i.up ? (linkUp(n) ? 'up' : 'down') : 'down']);
      else for (const n of Object.keys(c.ports)) rows.push([ifLong(n), 'unassigned', 'YES', 'unset', linkUp(n) ? 'up' : 'down', linkUp(n) ? 'up' : 'down']);
      say(rows.map(r => r[0].padEnd(23) + r[1].padEnd(16) + r[2].padEnd(4) + r[3].padEnd(7) + r[4].padEnd(22) + r[5]).join('\n'));
    };
    const linkUp = port => { const l = lab.links.find(x => (x[0] === devId && x[1] === port) || (x[2] === devId && x[3] === port)); if (!l) return false; const other = l[0] === devId ? [l[2], l[3]] : [l[0], l[1]]; const od = lab.devices.find(x => x.id === other[0]); const mine = routerOnly ? c.interfaces[port].up : true; const theirs = od.type === 'router' ? sim.cfg[od.id].interfaces[other[1]].up : true; return mine && theirs; };
    const showRoute = () => {
      const lines = ['Codes: C - connected, L - local, S - static, O - OSPF', ''];
      for (const [n, i] of Object.entries(c.interfaces)) if (i.ip && i.up) { lines.push(`C        ${intToIp(netOf(i.ip, i.mask))}/${maskLen(i.mask)} is directly connected, ${ifLong(n)}`); lines.push(`L        ${i.ip}/32 is directly connected, ${ifLong(n)}`); }
      for (const r of c.routes) lines.push(`S        ${r.net}/${maskLen(r.mask)} [1/0] via ${r.nh}`);
      for (const r of sim.learned(devId)) lines.push(`O        ${r.net}/${maskLen(r.mask)} [110/2] via ${r.nh}`);
      say(lines.length > 2 ? lines.join('\n') : lines.concat(['% No routes (no interfaces are up with an address).']).join('\n'));
    };
    const showRun = () => {
      const lines = ['Building configuration...', '!', `hostname ${c.hostname}`, '!'];
      if (routerOnly) {
        if (c.enableSecret) lines.push('enable secret 9 $9$hashed$secret');
        if (c.domain) lines.push(`ip domain name ${c.domain}`);
        for (const [u] of Object.entries(c.users)) lines.push(`username ${u} secret 9 $9$hashed$secret`);
        lines.push('!');
        for (const [n, i] of Object.entries(c.interfaces)) { lines.push(`interface ${ifLong(n)}`); if (i.desc) lines.push(` description ${i.desc}`); lines.push(i.ip ? ` ip address ${i.ip} ${i.mask}` : ' no ip address'); if (!i.up) lines.push(' shutdown'); lines.push('!'); }
        if (c.ospf) { lines.push(`router ospf ${c.ospf.pid}`); if (c.ospf.rid) lines.push(` router-id ${c.ospf.rid}`); for (const p of c.ospf.passive) lines.push(` passive-interface ${ifLong(p)}`); for (const n of c.ospf.networks) lines.push(` network ${n.addr} ${n.wild} area ${n.area}`); lines.push('!'); }
        for (const r of c.routes) lines.push(`ip route ${r.net} ${r.mask} ${r.nh}`);
        lines.push('!', 'line vty 0 4', c.vty.loginLocal ? ' login local' : ' login', ` transport input ${c.vty.transport}`);
      } else {
        for (const [n, p] of Object.entries(c.ports)) { lines.push(`interface ${ifLong(n)}`); if (p.mode !== 'dynamic') lines.push(` switchport mode ${p.mode}`); if (p.vlan !== 1) lines.push(` switchport access vlan ${p.vlan}`); lines.push('!'); }
      }
      lines.push('end');
      say(lines.join('\n'));
    };
    const showVlan = () => {
      const lines = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
      for (const [v, name] of Object.entries(c.vlans).sort((a, b) => a[0] - b[0])) lines.push(`${String(v).padEnd(5)}${name.padEnd(33)}active    ${Object.entries(c.ports).filter(([, p]) => p.mode !== 'trunk' && p.vlan === Number(v)).map(([n]) => ifLong(n).replace('FastEthernet', 'Fa')).join(', ')}`);
      say(lines.join('\n'));
    };
    const doPing = ip => { const r = sim.ping(devId, ip); say(`Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${ip}, timeout is 2 seconds:\n${r.ok ? '!!!!!' : '.....'}\nSuccess rate is ${r.ok ? '100 percent (5/5)' : '0 percent (0/5)'}`, r.ok ? 'ok' : 'err'); if (!r.ok && r.reason) say('! ' + r.reason, 'sys'); };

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
      [['config', 'if', 'router', 'vlan', 'line'], 'end', () => { sh.mode = 'priv'; }],
      [['config'], 'hostname <word>', a => { c.hostname = a[0]; }],
      [['config'], 'enable secret <word>', a => { if (routerOnly) c.enableSecret = a[0]; }],
      [['config'], 'service password-encryption', () => {}],
      [['config'], 'no ip domain-lookup', () => {}],
      [['config'], 'no ip domain lookup', () => {}],
      [['config', 'if', 'router', 'vlan', 'line'], 'interface <if>', a => {
        const exists = routerOnly ? c.interfaces[a[0]] : switchOnly ? c.ports[a[0]] : null;
        if (!exists) return err(`% Invalid interface: ${ifLong(a[0])} does not exist on ${c.hostname}.`);
        sh.mode = 'if'; sh.iface = a[0];
      }],
      [['if'], 'ip address <ip> <ip>', a => { if (!routerOnly) return err('% This switch port is layer 2 only.'); if (maskLen(a[1]) < 1) return err('% Bad mask ' + a[1]); const net = netOf(a[0], a[1]), bc = (net | (~ipToInt(a[1]) >>> 0)) >>> 0; if (maskLen(a[1]) < 31 && (ipToInt(a[0]) === net || ipToInt(a[0]) === bc)) return err('% Bad address: that is the network or broadcast address.'); const clash = Object.entries(c.interfaces).find(([n, i]) => n !== sh.iface && i.ip && sameNet(i.ip, a[0], i.mask)); if (clash) return err(`% ${intToIp(net)} overlaps with ${ifLong(clash[0])}`); Object.assign(iface(), {ip: a[0], mask: a[1]}); }],
      [['if'], 'no ip address', () => { if (routerOnly) Object.assign(iface(), {ip: '', mask: ''}); }],
      [['if'], 'no shutdown', () => { if (routerOnly) { iface().up = true; say(`%LINK-5-CHANGED: Interface ${ifLong(sh.iface)}, changed state to up`, 'sys'); } }],
      [['if'], 'shutdown', () => { if (routerOnly) { iface().up = false; say(`%LINK-5-CHANGED: Interface ${ifLong(sh.iface)}, changed state to administratively down`, 'sys'); } }],
      [['if'], 'description <rest>', a => { if (routerOnly) iface().desc = a[0]; }],
      [['if'], 'switchport mode access', () => { if (!switchOnly) return err('% Invalid input detected.'); iface().mode = 'access'; }],
      [['if'], 'switchport mode trunk', () => { if (!switchOnly) return err('% Invalid input detected.'); iface().mode = 'trunk'; }],
      [['if'], 'switchport access vlan <num>', a => { if (!switchOnly) return err('% Invalid input detected.'); if (a[0] < 1 || a[0] > 4094) return err('% Bad VLAN list'); if (!c.vlans[a[0]]) { c.vlans[a[0]] = 'VLAN' + String(a[0]).padStart(4, '0'); say('% Access VLAN does not exist. Creating vlan ' + a[0], 'sys'); } iface().vlan = a[0]; }],
      [['config', 'vlan'], 'vlan <num>', a => { if (!switchOnly) return err('% Invalid input detected.'); if (a[0] < 2 || a[0] > 4094) return err('% Bad VLAN list'); c.vlans[a[0]] ??= 'VLAN' + String(a[0]).padStart(4, '0'); sh.mode = 'vlan'; sh.iface = a[0]; }],
      [['vlan'], 'name <word>', a => { c.vlans[sh.iface] = a[0]; }],
      [['config'], 'ip route <ip> <ip> <ip>', a => { if (!routerOnly) return err('% Invalid input detected.'); if (maskLen(a[1]) < 0) return err('% Inconsistent address and mask'); if (netOf(a[0], a[1]) !== ipToInt(a[0])) return err('% Inconsistent address and mask'); if (!c.routes.some(r => r.net === a[0] && r.mask === a[1] && r.nh === a[2])) c.routes.push({net: a[0], mask: a[1], nh: a[2]}); }],
      [['config'], 'no ip route <ip> <ip> <ip>', a => { c.routes = c.routes.filter(r => !(r.net === a[0] && r.mask === a[1] && r.nh === a[2])); }],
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
      [['line'], 'password <word>', () => {}]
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
        if (w0 === 'ipconfig') return say(`Ethernet adapter:\n   IPv4 Address. . . : ${c.ip}\n   Subnet Mask . . . : ${c.mask}\n   Default Gateway . : ${c.gw || '(none)'}`);
        if (w0 === 'ping' && words[1]) { const r = sim.ping(devId, words[1]); say(`Pinging ${words[1]} with 32 bytes of data:\n` + (r.ok ? `Reply from ${words[1]}: bytes=32 time<1ms TTL=${255 - r.path.length}\n`.repeat(4) : 'Request timed out.\n'.repeat(4)) + `Packets: Sent = 4, Received = ${r.ok ? 4 : 0}, Lost = ${r.ok ? 0 : 4}`, r.ok ? 'ok' : 'err'); if (!r.ok) say('! ' + r.reason, 'sys'); return; }
        return err('PC commands: ipconfig, ping <address>');
      }
      if (words[0].toLowerCase() === 'exit') { sh.mode = {user: 'user', priv: 'user', config: 'priv', if: 'config', router: 'config', vlan: 'config', line: 'config'}[sh.mode]; return; }
      let mode = sh.mode;
      if (words[0].toLowerCase() === 'do' && !['user', 'priv'].includes(mode)) { words = words.slice(1); mode = 'priv'; }
      let partial = false;
      for (const [modes, pattern, fn] of cmds) {
        if (!modes.includes(mode)) continue;
        const m = tokenMatch(pattern, words);
        if (m && m.args) {
          const before = JSON.stringify(c);
          fn(m.args);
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
    const cfg = freshConfig(lab), sim = makeSim(lab, cfg);
    session = {lab, sim, shells: {}, outputs: {}, selected: lab.devices.find(d => d.type !== 'pc').id, pingFrom: lab.devices.find(d => d.type === 'pc').id, pingTo: '', pingResult: null, histIndex: -1, hint: false, celebrated: false, saved: labStats()[id]?.done};
    const pcs = lab.devices.filter(d => d.type === 'pc');
    session.pingTo = lab.objectives.map(o => (/→\s*(\d+\.\d+\.\d+\.\d+)/.exec(o.hint) || [])[1]).find(Boolean) || (pcs[1] ? pcs[1].ip : '');
    view = 'lab'; labId = id;
  }
  const shellFor = id => {
    if (!session.shells[id]) { session.outputs[id] = []; session.shells[id] = makeShell(session.lab, session.sim, id, session.outputs[id]); session.outputs[id].push({text: L(`Connected to ${id}. `, `${id}-এ যুক্ত। `) + (session.lab.devices.find(d => d.id === id).type === 'pc' ? 'ipconfig · ping <address>' : 'enable → configure terminal'), cls: 'sys'}); }
    return session.shells[id];
  };
  const objectiveState = () => session.lab.objectives.map(o => { try { return Boolean(o.check(session.sim)); } catch (e) { return false; } });

  // ---------- rendering ----------
  const icon = d => d.type === 'router'
    ? `<circle r="24" class="dev-router"/><path d="M-12 -4h9l-3 -4M-12 -4l3 4M12 4h-9l3 4M12 4l-3 -4" class="dev-glyph"/>`
    : d.type === 'switch' ? `<rect x="-30" y="-16" width="60" height="32" rx="7" class="dev-switch"/><path d="M-16 -5h22l-4 -4M16 5h-22l4 4" class="dev-glyph"/>`
      : `<rect x="-20" y="-17" width="40" height="27" rx="4" class="dev-pc"/><path d="M-9 15h18M0 10v5" class="dev-glyph dark"/>`;
  function topology() {
    const {lab, sim} = session, pos = id => lab.devices.find(d => d.id === id);
    const up = (id, port) => { const d = pos(id); return d.type === 'router' ? sim.cfg[id].interfaces[port].up : true; };
    const lines = lab.links.map(([a, ap, b, bp]) => { const A = pos(a), B = pos(b); const ok = up(a, ap) && up(b, bp); const vlan = (d, p) => (d.type === 'switch' ? sim.cfg[d.id].ports[p].vlan : null); const v = vlan(A, ap) ?? vlan(B, bp); const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2; return `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" class="link ${ok ? 'up' : 'down'}"/><circle cx="${A.x + (B.x - A.x) * 0.22}" cy="${A.y + (B.y - A.y) * 0.22}" r="4" class="led ${ok ? 'up' : 'down'}"/><circle cx="${A.x + (B.x - A.x) * 0.78}" cy="${A.y + (B.y - A.y) * 0.78}" r="4" class="led ${ok ? 'up' : 'down'}"/><text x="${A.x + (B.x - A.x) * 0.3}" y="${A.y + (B.y - A.y) * 0.3 - 8}" class="port">${h(ap === 'eth0' ? '' : ap.toUpperCase())}</text><text x="${A.x + (B.x - A.x) * 0.7}" y="${A.y + (B.y - A.y) * 0.7 - 8}" class="port">${h(bp === 'eth0' ? '' : bp.toUpperCase())}</text>${v != null ? `<text x="${mx}" y="${my + 16}" class="vlan-tag">VLAN ${v}</text>` : ''}`; }).join('');
    const nodes = lab.devices.map(d => { const c = sim.cfg[d.id]; const ips = d.type === 'pc' ? [c.ip] : d.type === 'router' ? Object.entries(c.interfaces).filter(([, i]) => i.ip).map(([n, i]) => `${n.toUpperCase()} ${i.ip}/${maskLen(i.mask)}`) : []; return `<g class="dev ${session.selected === d.id ? 'selected' : ''}" transform="translate(${d.x} ${d.y})" data-lab="select" data-value="${d.id}" role="button" tabindex="0" aria-label="${h(c.hostname || d.id)}">${icon(d)}<text y="${d.type === 'switch' ? 32 : 40}" class="dev-name">${h(d.type === 'pc' ? d.id : c.hostname)}</text>${ips.map((x, i) => `<text y="${(d.type === 'switch' ? 32 : 40) + 14 * (i + 1)}" class="dev-ip">${h(x)}</text>`).join('')}</g>`; }).join('');
    return `<div class="topo-wrap"><svg class="topo" viewBox="0 0 620 290" role="img" aria-label="Topology">${lines}${nodes}<circle r="7" class="packet" id="lab-packet" opacity="0"/></svg></div>`;
  }

  function renderList() {
    const st = labStats(), doneCount = LABS.filter(l => st[l.id]?.done).length;
    return `<section class="card"><button class="back-link" data-lab="close">${t('back')}</button><h2>${t('labsTitle')}</h2><p class="muted">${t('labsIntro')}</p>
      <div class="tool-stats"><div class="tool-stat"><strong>${doneCount}/${LABS.length}</strong><span>${t('labsDone')}</span></div></div>
      <div class="lab-list">${LABS.map((lab, i) => { const s = st[lab.id]; return `<button class="lab-item ${s?.done ? 'is-done' : ''}" data-lab="open" data-value="${lab.id}"><span class="lab-num">${s?.done ? '✓' : i + 1}</span><span class="lab-text"><strong>${h(L(...lab.title))}</strong><span>${h(t('level')[i])} · ${lab.objectives.length} ${t('objectivesShort')}${s?.done ? ' · ' + t('completed') : ''}</span></span><span class="tool-go" aria-hidden="true">›</span></button>`; }).join('')}</div></section>`;
  }

  function renderLab() {
    const {lab} = session, done = objectiveState(), all = done.every(Boolean);
    const shell = shellFor(session.selected), out = session.outputs[session.selected];
    const next = lab.objectives.find((o, i) => !done[i]);
    const targets = [...new Set(lab.devices.flatMap(d => d.type === 'pc' ? [session.sim.cfg[d.id].ip] : d.type === 'router' ? Object.values(session.sim.cfg[d.id].interfaces).map(i => i.ip).filter(Boolean) : []))];
    const pr = session.pingResult;
    return `<section class="card lab-card"><div class="row between wrap"><button class="back-link" data-lab="list">${t('backLabs')}</button><span class="pill">${done.filter(Boolean).length}/${done.length}</span></div>
      <h2>${h(L(...lab.title))}</h2><p class="muted">${h(L(...lab.brief))}</p>
      ${all ? `<div class="lab-done"><span aria-hidden="true">🏆</span><div><strong>${t('done')}</strong><span>${t('doneText')}</span></div></div>` : ''}
      <div class="lab-grid"><div class="lab-left">${topology()}
        <div class="lab-objectives"><h3>${t('objectives')}</h3><ol>${lab.objectives.map((o, i) => `<li class="${done[i] ? 'met' : ''}"><span class="obj-check" aria-hidden="true">${done[i] ? '✓' : ''}</span><span>${h(L(o.en, o.bn))}</span></li>`).join('')}</ol>
        <div class="row wrap lab-buttons"><button class="plain small-btn" data-lab="hint">💡 ${t('hint')}</button><button class="plain small-btn" data-lab="reset">↺ ${t('reset')}</button></div>
        ${session.hint ? `<div class="tool-feedback info"><strong>${t('nextHint')}:</strong>${next ? `<pre class="lab-hint">${h(next.hint)}</pre>` : ` ${t('allDoneHint')}`}</div>` : ''}</div>
        <div class="lab-ping"><h3>${t('pingTest')}</h3><div class="row wrap"><label>${t('from')} <select id="lab-ping-from">${lab.devices.filter(d => d.type !== 'switch').map(d => `<option value="${d.id}" ${session.pingFrom === d.id ? 'selected' : ''}>${h(session.sim.cfg[d.id].hostname || d.id)}</option>`).join('')}</select></label><label>${t('to')} <input id="lab-ping-to" list="lab-targets" value="${h(session.pingTo)}" inputmode="decimal" autocomplete="off"></label><datalist id="lab-targets">${targets.map(x => `<option value="${x}">`).join('')}</datalist><button class="primary small-btn" data-lab="ping">${t('ping')}</button></div>
        ${pr ? `<div class="tool-feedback ${pr.ok ? 'good' : 'bad'}" role="status"><strong>${pr.ok ? '✓ ' + t('success') : '✗ ' + t('failure')}</strong> <span class="muted">${t('path')}: ${pr.path.map(id => h(session.sim.cfg[id].hostname || id)).join(' → ')}</span>${pr.ok ? '' : `<p>${h(pr.reason)}</p>`}</div>` : ''}</div></div>
      <div class="lab-right"><h3>${t('console')} · ${h(session.sim.cfg[session.selected].hostname || session.selected)}</h3><div class="dev-tabs">${lab.devices.map(d => `<button type="button" class="chip ${session.selected === d.id ? 'on' : ''}" data-lab="select" data-value="${d.id}">${h(session.sim.cfg[d.id].hostname || d.id)}</button>`).join('')}</div>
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
    const done = objectiveState();
    if (done.every(Boolean) && !session.celebrated) {
      session.celebrated = true;
      const st = labStats();
      if (!st[session.lab.id]?.done) { st[session.lab.id] = {done: true, date: new Date().toISOString().slice(0, 10)}; persist(); window.CCNA_GAMIFY?.celebrate?.(L('Lab complete!', 'ল্যাব সম্পূর্ণ!')); }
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
    else if (a === 'select') { session.selected = v; session.histIndex = -1; if (session.lab.devices.find(d => d.id === v).type !== 'switch') session.pingFrom = v; rerender('lab-input'); }
    else if (a === 'hint') { session.hint = !session.hint; rerender(); }
    else if (a === 'reset') {
      const doReset = () => { openLab(session.lab.id); rerender('lab-input'); };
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
    afterChange();
    rerender('lab-input');
  });

  window.CCNA_LABS = {
    active: () => Boolean(view), render: render_, reset: () => { view = null; session = null; },
    open: () => { view = 'list'; },
    count: () => LABS.length, doneCount: () => LABS.filter(l => labStats()[l.id]?.done).length,
    _test: {LABS, freshConfig, makeSim, makeShell}
  };
})();
