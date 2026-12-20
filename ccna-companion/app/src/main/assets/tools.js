// Practice tools: subnetting trainer and Cisco IOS command practice.
// Loaded after app.js; uses its globals (state, save, render, esc) only at runtime.
(function () {
  'use strict';

  // ---------- strings ----------
  const T = {
    en: {
      toolsTitle: 'Practice tools',
      subnetTitle: 'Subnetting trainer', subnetIntro: 'Unlimited random IPv4 questions with step-by-step answers.',
      cliTitle: 'IOS command practice', cliIntro: 'Type real Cisco commands at the right prompt. Abbreviations like "conf t" work.',
      open: 'Open', back: '← Back to practice', backTool: '← Back',
      answered: 'Answered', accuracy: 'Accuracy', bestStreak: 'Best streak', sprintBest: 'Best sprint', none: '—',
      levelEasy: 'Last octet (/24–/30)', levelAll: 'All prefixes (/8–/30)', level: 'Difficulty',
      practice: 'Practice (no limit)', sprint: 'Timed sprint · 10 questions',
      check: 'Check', next: 'Next', yes: 'Yes', no: 'No', skip: 'Skip', hint: 'Hint', showAnswer: 'Show answer',
      correct: 'Correct!', wrong: 'Not quite.', answerIs: 'Answer', youTyped: 'You typed', steps: 'How to work it out',
      streak: 'Streak', question: 'Question', of: 'of',
      sprintDone: 'Sprint finished', score: 'Score', time: 'Time', newBest: 'New best!', again: 'Try again', review: 'Review mistakes',
      placeholderIp: 'e.g. 192.168.1.64', placeholderNum: 'e.g. 30', placeholderPrefix: 'e.g. /26',
      kbd: 'Keyboard: Enter to check and to go to the next question.',
      cliStart: 'Start 10 commands', cliReference: 'Command reference', allTopics: 'All topics',
      cliPlaceholder: 'command', cliDone: 'Round finished', commands: 'commands', searchCommands: 'Search commands',
      hintFirst: 'Starts with', expected: 'Expected', mode: 'Mode', noMatch: 'No commands match.',
      task: 'Task', revealed: 'Answer shown', cliKbd: 'Keyboard: Enter to check, Enter again for the next command.'
    },
    bn: {
      toolsTitle: 'প্র্যাকটিস টুল',
      subnetTitle: 'সাবনেটিং ট্রেনার', subnetIntro: 'অসীম র‍্যান্ডম IPv4 প্রশ্ন, ধাপে ধাপে উত্তরসহ।',
      cliTitle: 'IOS কমান্ড প্র্যাকটিস', cliIntro: 'সঠিক প্রম্পটে আসল Cisco কমান্ড লেখো। "conf t"-এর মতো সংক্ষেপও চলবে।',
      open: 'খোলো', back: '← প্র্যাকটিসে ফিরে যাও', backTool: '← ফিরে যাও',
      answered: 'উত্তর দেওয়া', accuracy: 'সঠিকতা', bestStreak: 'সেরা ধারা', sprintBest: 'সেরা স্প্রিন্ট', none: '—',
      levelEasy: 'শেষ অক্টেট (/24–/30)', levelAll: 'সব প্রিফিক্স (/8–/30)', level: 'কঠিনতা',
      practice: 'প্র্যাকটিস (সীমা নেই)', sprint: 'সময়ভিত্তিক স্প্রিন্ট · ১০ প্রশ্ন',
      check: 'যাচাই করো', next: 'পরেরটি', yes: 'হ্যাঁ', no: 'না', skip: 'বাদ দাও', hint: 'ইঙ্গিত', showAnswer: 'উত্তর দেখাও',
      correct: 'সঠিক!', wrong: 'হয়নি।', answerIs: 'উত্তর', youTyped: 'তুমি লিখেছ', steps: 'কীভাবে বের করবে',
      streak: 'ধারা', question: 'প্রশ্ন', of: '/',
      sprintDone: 'স্প্রিন্ট শেষ', score: 'স্কোর', time: 'সময়', newBest: 'নতুন সেরা!', again: 'আবার চেষ্টা করো', review: 'ভুলগুলো দেখো',
      placeholderIp: 'যেমন 192.168.1.64', placeholderNum: 'যেমন 30', placeholderPrefix: 'যেমন /26',
      kbd: 'কীবোর্ড: Enter দিয়ে যাচাই আর পরের প্রশ্ন।',
      cliStart: '১০টি কমান্ড শুরু করো', cliReference: 'কমান্ড রেফারেন্স', allTopics: 'সব বিষয়',
      cliPlaceholder: 'কমান্ড', cliDone: 'রাউন্ড শেষ', commands: 'কমান্ড', searchCommands: 'কমান্ড খোঁজো',
      hintFirst: 'শুরু হয়', expected: 'সঠিক কমান্ড', mode: 'মোড', noMatch: 'কোনো কমান্ড মেলেনি।',
      task: 'কাজ', revealed: 'উত্তর দেখানো হয়েছে', cliKbd: 'কীবোর্ড: Enter দিয়ে যাচাই, আবার Enter দিয়ে পরের কমান্ড।'
    }
  };
  const lang = () => (typeof state !== 'undefined' && state.lang === 'en' ? 'en' : 'bn');
  const t = key => T[lang()][key] ?? T.en[key] ?? key;
  const L = (en, bn) => (lang() === 'en' ? en : bn);
  const h = value => (typeof esc === 'function' ? esc(value) : String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));

  // ---------- IPv4 math ----------
  const ipToInt = ip => ip.split('.').reduce((n, o) => ((n << 8) | Number(o)) >>> 0, 0) >>> 0;
  const intToIp = n => [24, 16, 8, 0].map(s => (n >>> s) & 255).join('.');
  const maskOf = p => (p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0);
  const networkOf = (ip, p) => (ip & maskOf(p)) >>> 0;
  const broadcastOf = (ip, p) => (networkOf(ip, p) | (~maskOf(p) >>> 0)) >>> 0;
  const usable = p => (p >= 31 ? 0 : 2 ** (32 - p) - 2);
  const bin8 = n => n.toString(2).padStart(8, '0');
  const binIp = n => [24, 16, 8, 0].map(s => bin8((n >>> s) & 255)).join('.');
  const prefixForHosts = need => { for (let p = 30; p >= 1; p--) if (usable(p) >= need) return p; return 1; };
  const validIp = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every(o => Number(o) <= 255);

  // Seedable random so tests are repeatable.
  let rand = Math.random;
  const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const pick = list => list[Math.floor(rand() * list.length)];

  function randomHost(p) {
    // Mostly private ranges, sometimes public-looking ones (never 0, 127, multicast).
    const first = pick([10, 10, 172, 192, 192, ri(1, 223)].filter(x => x !== 127));
    let ip;
    if (first === 172) ip = [172, ri(16, 31), ri(0, 255), ri(0, 255)];
    else if (first === 192) ip = [192, 168, ri(0, 255), ri(0, 255)];
    else ip = [first, ri(0, 255), ri(0, 255), ri(0, 255)];
    let n = ipToInt(ip.join('.'));
    const net = networkOf(n, p), bc = broadcastOf(n, p);
    if (n === net) n = (net + 1) >>> 0;
    if (n === bc) n = (bc - 1) >>> 0;
    return n;
  }

  function stepsFor(n, p) {
    const mask = maskOf(p), net = networkOf(n, p), bc = broadcastOf(n, p), hostBits = 32 - p;
    const out = [L(`/${p} means ${p} network bits and ${hostBits} host bits, so the mask is ${intToIp(mask)}.`,
      `/${p} মানে ${p}টি নেটওয়ার্ক বিট আর ${hostBits}টি হোস্ট বিট, তাই মাস্ক ${intToIp(mask)}।`)];
    if (p % 8 === 0) {
      const k = p / 8;
      out.push(L(`The mask ends exactly after octet ${k}: keep the first ${k} octet(s), set the rest to 0 for the network and to 255 for the broadcast.`,
        `মাস্ক ঠিক ${k} নম্বর অক্টেটের পরে শেষ: প্রথম ${k}টি অক্টেট একই থাকবে, বাকিগুলো নেটওয়ার্কে 0 আর ব্রডকাস্টে 255।`));
    } else {
      const k = Math.floor(p / 8); // 0-based interesting octet
      const shift = 24 - 8 * k, m = (mask >>> shift) & 255, block = 256 - m, v = (n >>> shift) & 255, start = Math.floor(v / block) * block;
      out.push(L(`The interesting octet is octet ${k + 1} (mask value ${m}). Block size = 256 − ${m} = ${block}.`,
        `গুরুত্বপূর্ণ অক্টেট হলো ${k + 1} নম্বর (মাস্কের মান ${m})। ব্লক সাইজ = 256 − ${m} = ${block}।`));
      out.push(L(`In that octet the address has ${v}. Multiples of ${block}: ${start} ≤ ${v} < ${start + block}, so the subnet starts at ${start}.`,
        `ওই অক্টেটে ঠিকানার মান ${v}। ${block}-এর গুণিতক: ${start} ≤ ${v} < ${start + block}, তাই সাবনেট শুরু ${start} থেকে।`));
    }
    out.push(L(`Network = ${intToIp(net)}, broadcast = ${intToIp(bc)} (the next subnet minus one).`,
      `নেটওয়ার্ক = ${intToIp(net)}, ব্রডকাস্ট = ${intToIp(bc)} (পরের সাবনেটের আগের ঠিকানা)।`));
    out.push(L(`Usable hosts: ${intToIp((net + 1) >>> 0)} to ${intToIp((bc - 1) >>> 0)}, which is 2^${hostBits} − 2 = ${usable(p)} addresses.`,
      `ব্যবহারযোগ্য হোস্ট: ${intToIp((net + 1) >>> 0)} থেকে ${intToIp((bc - 1) >>> 0)}, মোট 2^${hostBits} − 2 = ${usable(p)}টি।`));
    return out;
  }

  const normIp = s => String(s).trim().replace(/\s+/g, '');
  const normNum = s => String(s).trim().replace(/[,\s]/g, '');
  const normPrefix = s => String(s).trim().replace(/^\//, '').replace(/\s+/g, '');
  const yesNo = s => { const v = String(s).trim().toLowerCase(); return ['yes', 'y', 'হ্যাঁ', 'হা', 'হ্যা'].includes(v) ? 'yes' : ['no', 'n', 'না'].includes(v) ? 'no' : ''; };

  const SUBNET_TYPES = ['network', 'network', 'broadcast', 'broadcast', 'first', 'last', 'hosts', 'mask', 'prefix', 'wildcard', 'needPrefix', 'same'];

  function makeSubnetQuestion(level, forcedType) {
    const type = forcedType || pick(SUBNET_TYPES);
    const p = level === 'easy' ? ri(24, 30) : pick([ri(8, 15), ri(16, 23), ri(16, 23), ri(24, 30), ri(24, 30)]);
    const n = randomHost(p), cidr = `${intToIp(n)}/${p}`, mono = s => `<code>${h(s)}</code>`;
    const q = {type, input: 'ip', placeholder: t('placeholderIp')};
    const net = networkOf(n, p), bc = broadcastOf(n, p);
    if (type === 'network') Object.assign(q, {prompt: L(`What is the network address of ${mono(cidr)}?`, `${mono(cidr)}-এর নেটওয়ার্ক ঠিকানা কী?`), answer: intToIp(net), steps: stepsFor(n, p)});
    else if (type === 'broadcast') Object.assign(q, {prompt: L(`What is the broadcast address of ${mono(cidr)}?`, `${mono(cidr)}-এর ব্রডকাস্ট ঠিকানা কী?`), answer: intToIp(bc), steps: stepsFor(n, p)});
    else if (type === 'first') Object.assign(q, {prompt: L(`What is the first usable host address in the subnet of ${mono(cidr)}?`, `${mono(cidr)}-এর সাবনেটে প্রথম ব্যবহারযোগ্য হোস্ট ঠিকানা কী?`), answer: intToIp((net + 1) >>> 0), steps: stepsFor(n, p)});
    else if (type === 'last') Object.assign(q, {prompt: L(`What is the last usable host address in the subnet of ${mono(cidr)}?`, `${mono(cidr)}-এর সাবনেটে শেষ ব্যবহারযোগ্য হোস্ট ঠিকানা কী?`), answer: intToIp((bc - 1) >>> 0), steps: stepsFor(n, p)});
    else if (type === 'hosts') Object.assign(q, {input: 'num', placeholder: t('placeholderNum'), prompt: L(`How many usable host addresses does a ${mono('/' + p)} subnet have?`, `একটি ${mono('/' + p)} সাবনেটে কতগুলো ব্যবহারযোগ্য হোস্ট ঠিকানা থাকে?`), answer: String(usable(p)),
      steps: [L(`Host bits = 32 − ${p} = ${32 - p}.`, `হোস্ট বিট = 32 − ${p} = ${32 - p}।`), L(`Usable hosts = 2^${32 - p} − 2 = ${2 ** (32 - p)} − 2 = ${usable(p)} (the network and broadcast addresses can't be used).`, `ব্যবহারযোগ্য হোস্ট = 2^${32 - p} − 2 = ${2 ** (32 - p)} − 2 = ${usable(p)} (নেটওয়ার্ক আর ব্রডকাস্ট ঠিকানা ব্যবহার করা যায় না)।`)]});
    else if (type === 'mask') Object.assign(q, {prompt: L(`Write the subnet mask for ${mono('/' + p)} in dotted decimal.`, `${mono('/' + p)}-এর সাবনেট মাস্ক ডটেড ডেসিমালে লেখো।`), placeholder: 'e.g. 255.255.255.0', answer: intToIp(maskOf(p)),
      steps: [L(`Write ${p} ones followed by ${32 - p} zeros: ${binIp(maskOf(p))}.`, `${p}টি 1 আর তারপর ${32 - p}টি 0 লেখো: ${binIp(maskOf(p))}।`), L(`Convert each octet to decimal: ${intToIp(maskOf(p))}.`, `প্রতিটি অক্টেট ডেসিমালে রূপান্তর করো: ${intToIp(maskOf(p))}।`)]});
    else if (type === 'prefix') Object.assign(q, {input: 'prefix', placeholder: t('placeholderPrefix'), prompt: L(`The mask ${mono(intToIp(maskOf(p)))} is which prefix length?`, `${mono(intToIp(maskOf(p)))} মাস্কটি কোন প্রিফিক্স দৈর্ঘ্য?`), answer: '/' + p,
      steps: [L(`In binary the mask is ${binIp(maskOf(p))}.`, `বাইনারিতে মাস্কটি ${binIp(maskOf(p))}।`), L(`Count the ones: ${p}, so it is /${p}.`, `1-গুলো গোনো: ${p}টি, তাই এটি /${p}।`)]});
    else if (type === 'wildcard') Object.assign(q, {prompt: L(`What wildcard mask matches a ${mono('/' + p)} subnet (as used in ACLs and OSPF network commands)?`, `${mono('/' + p)} সাবনেটের জন্য wildcard মাস্ক কী (ACL আর OSPF network কমান্ডে যেমন লাগে)?`), placeholder: 'e.g. 0.0.0.255', answer: intToIp(~maskOf(p) >>> 0),
      steps: [L(`The subnet mask for /${p} is ${intToIp(maskOf(p))}.`, `/${p}-এর সাবনেট মাস্ক ${intToIp(maskOf(p))}।`), L(`Wildcard = 255.255.255.255 − mask = ${intToIp(~maskOf(p) >>> 0)}.`, `Wildcard = 255.255.255.255 − মাস্ক = ${intToIp(~maskOf(p) >>> 0)}।`)]});
    else if (type === 'needPrefix') {
      const need = pick([ri(2, 14), ri(15, 62), ri(63, 254), ri(255, 1022), ri(1023, 4000)]), np = prefixForHosts(need), hb = 32 - np;
      Object.assign(q, {input: 'prefix', placeholder: t('placeholderPrefix'), prompt: L(`What is the longest prefix (smallest subnet) that can hold ${mono(need + ' hosts')}?`, `${mono(need + 'টি হোস্ট')} রাখতে পারে এমন সবচেয়ে লম্বা প্রিফিক্স (সবচেয়ে ছোট সাবনেট) কোনটি?`), answer: '/' + np,
        steps: [L(`Find the smallest h where 2^h − 2 ≥ ${need}.`, `এমন সবচেয়ে ছোট h খোঁজো যাতে 2^h − 2 ≥ ${need}।`), L(`h = ${hb}: 2^${hb} − 2 = ${usable(np)} hosts${hb > 2 ? `, while h = ${hb - 1} gives only ${usable(np + 1)}` : ''}.`, `h = ${hb}: 2^${hb} − 2 = ${usable(np)}টি হোস্ট${hb > 2 ? `, আর h = ${hb - 1} দিলে মাত্র ${usable(np + 1)}টি` : ''}।`), L(`Prefix = 32 − ${hb} = /${np}.`, `প্রিফিক্স = 32 − ${hb} = /${np}।`)]});
    } else {
      const same = rand() < 0.5, size = 2 ** (32 - p);
      let other;
      if (same) { other = (net + 1 + Math.floor(rand() * Math.max(1, size - 2))) >>> 0; if (other === n) other = n === net + 1 ? (bc - 1) >>> 0 : (net + 1) >>> 0; }
      else { const dir = net + size + size <= 0xFFFFFFFF && (rand() < 0.5 || net < size) ? 1 : -1; const otherNet = (net + dir * size) >>> 0; other = (otherNet + 1 + Math.floor(rand() * Math.max(1, size - 2))) >>> 0; }
      const n1 = networkOf(n, p), n2 = networkOf(other, p);
      Object.assign(q, {input: 'yesno', prompt: L(`Are ${mono(intToIp(n))} and ${mono(intToIp(other))} in the same subnet if both use ${mono('/' + p)}?`, `দুটোই ${mono('/' + p)} ব্যবহার করলে ${mono(intToIp(n))} আর ${mono(intToIp(other))} কি একই সাবনেটে?`), answer: n1 === n2 ? 'yes' : 'no',
        steps: [L(`Network of ${intToIp(n)}/${p} = ${intToIp(n1)}.`, `${intToIp(n)}/${p}-এর নেটওয়ার্ক = ${intToIp(n1)}।`), L(`Network of ${intToIp(other)}/${p} = ${intToIp(n2)}.`, `${intToIp(other)}/${p}-এর নেটওয়ার্ক = ${intToIp(n2)}।`), n1 === n2 ? L('Same network address, so yes.', 'নেটওয়ার্ক ঠিকানা একই, তাই হ্যাঁ।') : L('Different network addresses, so no. A router is needed between them.', 'নেটওয়ার্ক ঠিকানা আলাদা, তাই না। এদের মধ্যে রাউটার লাগবে।')]});
    }
    return q;
  }

  function checkSubnetAnswer(q, raw) {
    if (q.input === 'ip') return normIp(raw) === q.answer;
    if (q.input === 'num') return normNum(raw) === q.answer;
    if (q.input === 'prefix') return normPrefix(raw) === q.answer.slice(1);
    if (q.input === 'yesno') return yesNo(raw) === q.answer;
    return false;
  }

  // ---------- IOS command practice ----------
  // Answers: plain words are keywords (may be abbreviated), {x} is an exact argument, {if:name} is an interface.
  const CLI_TOPICS = [
    ['basics', 'Device basics', 'ডিভাইসের মৌলিক'],
    ['interfaces', 'Interfaces', 'ইন্টারফেস'],
    ['vlans', 'VLANs and trunks', 'VLAN ও ট্রাঙ্ক'],
    ['stp', 'STP and EtherChannel', 'STP ও EtherChannel'],
    ['routing', 'Routing and OSPF', 'রাউটিং ও OSPF'],
    ['services', 'DHCP, NAT, NTP, syslog', 'DHCP, NAT, NTP, syslog'],
    ['security', 'ACLs, SSH, port security', 'ACL, SSH, পোর্ট সিকিউরিটি']
  ];
  const C = (id, topic, prompt, en, bn, answers, why, whyBn) => ({id, topic, prompt, en, bn, answers, why, whyBn});
  const CLI = [
    C('enable', 'basics', 'R1>', 'Enter privileged EXEC mode.', 'প্রিভিলেজড EXEC মোডে যাও।', ['enable'], 'User EXEC (>) only allows basic checks; enable moves to privileged EXEC (#).', 'User EXEC (>)-এ শুধু সাধারণ কাজ চলে; enable দিয়ে privileged EXEC (#)-এ যাওয়া যায়।'),
    C('conft', 'basics', 'R1#', 'Enter global configuration mode.', 'গ্লোবাল কনফিগারেশন মোডে যাও।', ['configure terminal'], 'Most settings are made from global configuration mode. "conf t" is the usual shortcut.', 'বেশিরভাগ সেটিং গ্লোবাল কনফিগারেশন মোড থেকে করা হয়। সাধারণ সংক্ষেপ "conf t"।'),
    C('hostname', 'basics', 'Router(config)#', 'Name this router R1.', 'রাউটারের নাম R1 দাও।', ['hostname {R1}'], 'The hostname appears in the prompt and identifies the device.', 'hostname প্রম্পটে দেখায় আর ডিভাইসটিকে চিহ্নিত করে।'),
    C('secret', 'basics', 'R1(config)#', 'Set an encrypted privileged-mode password: Cisco123', 'privileged মোডের জন্য এনক্রিপ্টেড পাসওয়ার্ড দাও: Cisco123', ['enable secret {Cisco123}'], 'enable secret stores a hashed password and overrides enable password.', 'enable secret পাসওয়ার্ড hash করে রাখে এবং enable password-এর চেয়ে অগ্রাধিকার পায়।'),
    C('spe', 'basics', 'R1(config)#', 'Encrypt all plain-text passwords in the configuration.', 'কনফিগারেশনের সব plain-text পাসওয়ার্ড এনক্রিপ্ট করো।', ['service password-encryption'], 'Applies weak Type 7 encryption so passwords are not readable at a glance.', 'দুর্বল Type 7 এনক্রিপশন দেয়, যাতে পাসওয়ার্ড এক নজরে পড়া না যায়।'),
    C('nodomain', 'basics', 'R1(config)#', 'Stop the router from treating mistyped commands as hostnames to look up.', 'ভুল লেখা কমান্ডকে hostname ভেবে খোঁজা বন্ধ করো।', ['no ip domain-lookup', 'no ip domain lookup'], 'Without this, a typo makes the router try a DNS lookup and you wait.', 'এটা না দিলে টাইপো হলে রাউটার DNS খুঁজতে থাকে আর অপেক্ষা করতে হয়।'),
    C('console', 'basics', 'R1(config)#', 'Go to the console line configuration.', 'কনসোল লাইনের কনফিগারেশনে যাও।', ['line console {0}'], 'Line settings (passwords, timeouts) are set under line console 0 or line vty.', 'লাইন সেটিং (পাসওয়ার্ড, টাইমআউট) line console 0 বা line vty-এর নিচে দেওয়া হয়।'),
    C('login', 'basics', 'R1(config-line)#', 'Require the line password at login.', 'লগইনের সময় লাইন পাসওয়ার্ড চাওয়া চালু করো।', ['login'], 'login checks the password set with "password" on this line.', 'login এই লাইনে "password" দিয়ে দেওয়া পাসওয়ার্ড যাচাই করে।'),
    C('save', 'basics', 'R1#', 'Save the running configuration so it survives a reload.', 'রানিং কনফিগারেশন সেভ করো, যাতে রিস্টার্টের পরও থাকে।', ['copy running-config startup-config', 'write memory', 'write'], 'Changes live in RAM until copied to NVRAM (startup-config).', 'পরিবর্তনগুলো NVRAM-এ (startup-config) কপি না করা পর্যন্ত RAM-এ থাকে।'),
    C('showrun', 'basics', 'R1#', 'Display the current running configuration.', 'বর্তমান রানিং কনফিগারেশন দেখাও।', ['show running-config'], '"sh run" is the common shortcut.', 'সাধারণ সংক্ষেপ "sh run"।'),

    C('intg', 'interfaces', 'R1(config)#', 'Enter interface GigabitEthernet0/0.', 'GigabitEthernet0/0 ইন্টারফেসে যাও।', ['interface {if:gigabitethernet0/0}'], '"int g0/0" works too.', '"int g0/0" লিখলেও চলবে।'),
    C('ipaddr', 'interfaces', 'R1(config-if)#', 'Give this interface the address 192.168.1.1/24.', 'এই ইন্টারফেসে 192.168.1.1/24 ঠিকানা দাও।', ['ip address {192.168.1.1} {255.255.255.0}'], 'IOS takes the mask in dotted decimal, not /24.', 'IOS-এ মাস্ক /24 নয়, ডটেড ডেসিমালে দিতে হয়।'),
    C('noshut', 'interfaces', 'R1(config-if)#', 'Turn the interface on.', 'ইন্টারফেসটি চালু করো।', ['no shutdown'], 'Router interfaces are administratively down by default.', 'রাউটারের ইন্টারফেস ডিফল্টভাবে administratively down থাকে।'),
    C('desc', 'interfaces', 'R1(config-if)#', 'Label the interface as LAN-USERS.', 'ইন্টারফেসের বর্ণনা LAN-USERS দাও।', ['description {LAN-USERS}'], 'Descriptions document what a link connects to.', 'description দিয়ে লিংকটি কোথায় যুক্ত তা লিখে রাখা হয়।'),
    C('ipv6addr', 'interfaces', 'R1(config-if)#', 'Assign the IPv6 address 2001:db8:1::1/64.', 'IPv6 ঠিকানা 2001:db8:1::1/64 দাও।', ['ipv6 address {2001:db8:1::1/64}'], 'IPv6 uses prefix-length notation directly.', 'IPv6-এ সরাসরি প্রিফিক্স দৈর্ঘ্য লেখা হয়।'),
    C('ipbrief', 'interfaces', 'R1#', 'Show a one-line summary of every interface and its IP address.', 'প্রতিটি ইন্টারফেস আর তার IP-এর এক লাইনের সারাংশ দেখাও।', ['show ip interface brief'], '"sh ip int br" shows status and protocol for each interface.', '"sh ip int br" প্রতিটি ইন্টারফেসের status আর protocol দেখায়।'),

    C('vlan', 'vlans', 'SW1(config)#', 'Create VLAN 10.', 'VLAN 10 তৈরি করো।', ['vlan {10}'], 'This creates the VLAN and enters VLAN configuration mode.', 'এতে VLAN তৈরি হয় এবং VLAN কনফিগারেশন মোডে যাওয়া যায়।'),
    C('vlanname', 'vlans', 'SW1(config-vlan)#', 'Name this VLAN SALES.', 'এই VLAN-এর নাম SALES দাও।', ['name {SALES}'], 'Names make VLANs easier to identify in show vlan brief.', 'নাম দিলে show vlan brief-এ VLAN চেনা সহজ হয়।'),
    C('access', 'vlans', 'SW1(config-if)#', 'Make this port an access port.', 'এই পোর্টকে access পোর্ট বানাও।', ['switchport mode access'], 'Access ports carry one VLAN and stop trunk negotiation.', 'Access পোর্ট একটি VLAN বহন করে এবং ট্রাঙ্ক নেগোসিয়েশন বন্ধ করে।'),
    C('accessvlan', 'vlans', 'SW1(config-if)#', 'Put this access port in VLAN 10.', 'এই access পোর্টটি VLAN 10-এ দাও।', ['switchport access vlan {10}'], 'Without it, access ports stay in VLAN 1.', 'এটা না দিলে access পোর্ট VLAN 1-এ থাকে।'),
    C('trunk', 'vlans', 'SW1(config-if)#', 'Make this port a trunk.', 'এই পোর্টকে ট্রাঙ্ক বানাও।', ['switchport mode trunk'], 'Trunks carry many VLANs using 802.1Q tags.', 'ট্রাঙ্ক 802.1Q ট্যাগ দিয়ে অনেক VLAN বহন করে।'),
    C('allowed', 'vlans', 'SW1(config-if)#', 'Allow only VLANs 10 and 20 on this trunk.', 'এই ট্রাঙ্কে শুধু VLAN 10 আর 20 চলতে দাও।', ['switchport trunk allowed vlan {10,20}'], 'Limiting VLANs on trunks reduces unnecessary traffic.', 'ট্রাঙ্কে VLAN সীমিত করলে অপ্রয়োজনীয় ট্রাফিক কমে।'),
    C('native', 'vlans', 'SW1(config-if)#', 'Set the trunk native VLAN to 99.', 'ট্রাঙ্কের native VLAN 99 করো।', ['switchport trunk native vlan {99}'], 'Untagged frames use the native VLAN; it must match on both ends.', 'ট্যাগ ছাড়া ফ্রেম native VLAN-এ যায়; দুই প্রান্তে একই হতে হবে।'),
    C('dot1q', 'vlans', 'R1(config-subif)#', 'Tag this router subinterface for VLAN 10 (router-on-a-stick).', 'এই রাউটার সাবইন্টারফেসকে VLAN 10-এর জন্য ট্যাগ করো (router-on-a-stick)।', ['encapsulation dot1q {10}'], 'Each subinterface handles one VLAN and acts as its gateway.', 'প্রতিটি সাবইন্টারফেস একটি VLAN সামলায় এবং তার গেটওয়ে হয়।'),
    C('vlanbrief', 'vlans', 'SW1#', 'List VLANs and which ports belong to them.', 'VLAN আর কোন পোর্ট কোন VLAN-এ তা দেখাও।', ['show vlan brief'], 'Trunk ports are not listed here.', 'ট্রাঙ্ক পোর্ট এখানে দেখায় না।'),
    C('showtrunk', 'vlans', 'SW1#', 'Show which ports are trunking and their allowed VLANs.', 'কোন পোর্ট ট্রাঙ্কিং করছে আর কোন VLAN অনুমোদিত তা দেখাও।', ['show interfaces trunk'], 'Use it to check native VLAN and allowed VLAN mismatches.', 'native VLAN আর allowed VLAN-এর অমিল খুঁজতে এটি কাজে লাগে।'),

    C('rapid', 'stp', 'SW1(config)#', 'Switch spanning tree to Rapid PVST+.', 'Spanning tree-কে Rapid PVST+ মোডে দাও।', ['spanning-tree mode rapid-pvst'], 'Rapid PVST+ (802.1w) converges much faster than classic STP.', 'Rapid PVST+ (802.1w) পুরোনো STP-এর চেয়ে অনেক দ্রুত converge করে।'),
    C('portfast', 'stp', 'SW1(config-if)#', 'Let this end-device port skip the listening and learning states.', 'এই end-device পোর্টকে listening আর learning ধাপ বাদ দিতে দাও।', ['spanning-tree portfast'], 'PortFast is for ports to PCs and servers, never to switches.', 'PortFast শুধু PC আর সার্ভারের পোর্টে, কখনো সুইচের দিকে নয়।'),
    C('bpduguard', 'stp', 'SW1(config-if)#', 'Shut this port down if it ever receives a BPDU.', 'এই পোর্টে BPDU এলে পোর্টটি বন্ধ করে দাও।', ['spanning-tree bpduguard enable'], 'BPDU Guard protects PortFast ports from someone plugging in a switch.', 'কেউ সুইচ লাগালে BPDU Guard PortFast পোর্টকে রক্ষা করে।'),
    C('root', 'stp', 'SW1(config)#', 'Make SW1 the root bridge for VLAN 10.', 'SW1-কে VLAN 10-এর root bridge বানাও।', ['spanning-tree vlan {10} root primary'], 'This lowers the bridge priority so SW1 wins the root election.', 'এতে bridge priority কমে, ফলে SW1 root নির্বাচনে জেতে।'),
    C('lacp', 'stp', 'SW1(config-if)#', 'Add this port to EtherChannel group 1 using LACP, actively negotiating.', 'এই পোর্টটি LACP দিয়ে EtherChannel গ্রুপ 1-এ দাও, সক্রিয়ভাবে নেগোসিয়েট করে।', ['channel-group {1} mode active'], 'active = LACP initiating; passive only responds. PAgP uses desirable/auto.', 'active মানে LACP নিজে শুরু করে; passive শুধু সাড়া দেয়। PAgP-তে desirable/auto।'),

    C('default', 'routing', 'R1(config)#', 'Add a default route through 203.0.113.1.', '203.0.113.1-এর মাধ্যমে একটি ডিফল্ট রাউট দাও।', ['ip route {0.0.0.0} {0.0.0.0} {203.0.113.1}'], '0.0.0.0/0 matches every destination with no better route.', '0.0.0.0/0 এমন সব গন্তব্যে মেলে যার ভালো রাউট নেই।'),
    C('static', 'routing', 'R1(config)#', 'Add a static route to 10.2.0.0/16 via 10.0.0.2.', '10.0.0.2-এর মাধ্যমে 10.2.0.0/16-এ static রাউট দাও।', ['ip route {10.2.0.0} {255.255.0.0} {10.0.0.2}'], 'Format: ip route network mask next-hop.', 'ফরম্যাট: ip route নেটওয়ার্ক মাস্ক next-hop।'),
    C('v6routing', 'routing', 'R1(config)#', 'Allow the router to forward IPv6 packets.', 'রাউটারকে IPv6 প্যাকেট ফরওয়ার্ড করতে দাও।', ['ipv6 unicast-routing'], 'Without it, a router can have IPv6 addresses but will not route IPv6.', 'এটা ছাড়া রাউটারে IPv6 ঠিকানা থাকলেও IPv6 রাউট করবে না।'),
    C('ospf', 'routing', 'R1(config)#', 'Start OSPF process 1.', 'OSPF প্রসেস 1 চালু করো।', ['router ospf {1}'], 'The process ID is local and does not need to match neighbors.', 'প্রসেস ID লোকাল, প্রতিবেশীর সাথে মেলার দরকার নেই।'),
    C('rid', 'routing', 'R1(config-router)#', 'Set the OSPF router ID to 1.1.1.1.', 'OSPF router ID 1.1.1.1 দাও।', ['router-id {1.1.1.1}'], 'A manual router ID is predictable; otherwise the highest loopback or interface IP is used.', 'হাতে দেওয়া router ID নির্দিষ্ট থাকে; নইলে সবচেয়ে বড় loopback বা ইন্টারফেস IP নেওয়া হয়।'),
    C('network', 'routing', 'R1(config-router)#', 'Advertise 10.0.0.0/24 in OSPF area 0.', 'OSPF area 0-তে 10.0.0.0/24 advertise করো।', ['network {10.0.0.0} {0.0.0.255} area {0}'], 'OSPF network statements use a wildcard mask.', 'OSPF network কমান্ডে wildcard মাস্ক লাগে।'),
    C('ospfint', 'routing', 'R1(config-if)#', 'Enable OSPF process 1, area 0, directly on this interface.', 'এই ইন্টারফেসে সরাসরি OSPF প্রসেস 1, area 0 চালু করো।', ['ip ospf {1} area {0}'], 'Interface-level OSPF is an alternative to network statements.', 'network কমান্ডের বদলে ইন্টারফেসেই OSPF চালু করা যায়।'),
    C('passive', 'routing', 'R1(config-router)#', 'Stop sending OSPF hellos out GigabitEthernet0/1 but keep advertising its network.', 'GigabitEthernet0/1 দিয়ে OSPF hello পাঠানো বন্ধ করো, কিন্তু তার নেটওয়ার্ক advertise চালু রাখো।', ['passive-interface {if:gigabitethernet0/1}'], 'Use it on LAN interfaces with no OSPF neighbors.', 'যেসব LAN ইন্টারফেসে OSPF প্রতিবেশী নেই সেখানে এটি দাও।'),
    C('ospfnei', 'routing', 'R1#', 'List OSPF neighbors and their state.', 'OSPF প্রতিবেশী আর তাদের অবস্থা দেখাও।', ['show ip ospf neighbor'], 'Healthy neighbors reach the FULL state (or 2WAY between DROTHERs).', 'ঠিক থাকলে প্রতিবেশী FULL অবস্থায় যায় (DROTHER-দের মধ্যে 2WAY)।'),
    C('route', 'routing', 'R1#', 'Show the IPv4 routing table.', 'IPv4 রাউটিং টেবিল দেখাও।', ['show ip route'], 'Codes show the source: C connected, S static, O OSPF.', 'কোড উৎস দেখায়: C connected, S static, O OSPF।'),

    C('excluded', 'services', 'R1(config)#', 'Stop DHCP from handing out 192.168.1.1 to 192.168.1.10.', 'DHCP যেন 192.168.1.1 থেকে 192.168.1.10 না দেয়।', ['ip dhcp excluded-address {192.168.1.1} {192.168.1.10}'], 'Reserve addresses for gateways, servers and printers.', 'গেটওয়ে, সার্ভার আর প্রিন্টারের জন্য ঠিকানা রেখে দাও।'),
    C('pool', 'services', 'R1(config)#', 'Create a DHCP pool named LAN.', 'LAN নামে একটি DHCP pool তৈরি করো।', ['ip dhcp pool {LAN}'], 'Pool settings are made in dhcp-config mode.', 'pool-এর সেটিং dhcp-config মোডে দেওয়া হয়।'),
    C('poolnet', 'services', 'R1(dhcp-config)#', 'Hand out addresses from 192.168.1.0/24.', '192.168.1.0/24 থেকে ঠিকানা দাও।', ['network {192.168.1.0} {255.255.255.0}', 'network {192.168.1.0} {/24}'], 'Defines which subnet the pool leases addresses from.', 'pool কোন সাবনেট থেকে ঠিকানা দেবে তা ঠিক করে।'),
    C('gw', 'services', 'R1(dhcp-config)#', 'Give clients 192.168.1.1 as their default gateway.', 'ক্লায়েন্টদের ডিফল্ট গেটওয়ে 192.168.1.1 দাও।', ['default-router {192.168.1.1}'], 'Clients get the gateway from DHCP option 3.', 'ক্লায়েন্ট DHCP option 3 থেকে গেটওয়ে পায়।'),
    C('helper', 'services', 'R1(config-if)#', 'Relay DHCP requests on this interface to the server 10.0.0.5.', 'এই ইন্টারফেসের DHCP অনুরোধ 10.0.0.5 সার্ভারে পাঠাও।', ['ip helper-address {10.0.0.5}'], 'Needed when the DHCP server is on a different subnet.', 'DHCP সার্ভার অন্য সাবনেটে থাকলে এটি লাগে।'),
    C('natin', 'services', 'R1(config-if)#', 'Mark this interface as the inside of NAT.', 'এই ইন্টারফেসকে NAT-এর inside হিসেবে চিহ্নিত করো।', ['ip nat inside'], 'The outside interface gets "ip nat outside".', 'বাইরের ইন্টারফেসে "ip nat outside" দিতে হয়।'),
    C('pat', 'services', 'R1(config)#', 'Translate addresses matched by ACL 1 to GigabitEthernet0/1\'s address, sharing it with ports (PAT).', 'ACL 1-এ মেলা ঠিকানাগুলোকে GigabitEthernet0/1-এর ঠিকানায় অনুবাদ করো, পোর্ট দিয়ে ভাগ করে (PAT)।', ['ip nat inside source list {1} interface {if:gigabitethernet0/1} overload'], 'overload lets many inside hosts share one public address.', 'overload দিয়ে অনেক inside হোস্ট একটি পাবলিক ঠিকানা ভাগ করে।'),
    C('nattrans', 'services', 'R1#', 'Show current NAT translations.', 'বর্তমান NAT অনুবাদগুলো দেখাও।', ['show ip nat translations'], 'Shows inside local/global and outside addresses.', 'inside local/global আর outside ঠিকানা দেখায়।'),
    C('ntp', 'services', 'R1(config)#', 'Use 10.0.0.10 as the NTP time server.', 'NTP টাইম সার্ভার হিসেবে 10.0.0.10 ব্যবহার করো।', ['ntp server {10.0.0.10}'], 'Correct time makes logs and certificates trustworthy.', 'সঠিক সময় থাকলে লগ আর সার্টিফিকেট বিশ্বাসযোগ্য হয়।'),
    C('syslog', 'services', 'R1(config)#', 'Send log messages to the syslog server 10.0.0.20.', 'লগ বার্তাগুলো 10.0.0.20 syslog সার্ভারে পাঠাও।', ['logging host {10.0.0.20}', 'logging {10.0.0.20}'], 'Central logging keeps messages after a reboot.', 'কেন্দ্রীয় লগিং রিবুটের পরও বার্তা রাখে।'),

    C('acl', 'security', 'R1(config)#', 'Create standard ACL 10 permitting 192.168.1.0/24.', '192.168.1.0/24 অনুমোদন করে standard ACL 10 তৈরি করো।', ['access-list {10} permit {192.168.1.0} {0.0.0.255}'], 'ACLs use wildcard masks; an implicit deny any ends every ACL.', 'ACL-এ wildcard মাস্ক লাগে; প্রতিটি ACL-এর শেষে অদৃশ্য deny any থাকে।'),
    C('accessgroup', 'security', 'R1(config-if)#', 'Apply ACL 10 to traffic entering this interface.', 'এই ইন্টারফেসে ঢোকা ট্রাফিকে ACL 10 প্রয়োগ করো।', ['ip access-group {10} in'], 'Place standard ACLs close to the destination.', 'standard ACL গন্তব্যের কাছাকাছি বসাও।'),
    C('named', 'security', 'R1(config)#', 'Create a named extended ACL called BLOCK-WEB.', 'BLOCK-WEB নামে একটি named extended ACL তৈরি করো।', ['ip access-list extended {BLOCK-WEB}'], 'Named ACLs let you edit and reorder entries by sequence number.', 'named ACL-এ sequence নম্বর দিয়ে এন্ট্রি বদলানো যায়।'),
    C('domain', 'security', 'R1(config)#', 'Set the domain name example.com (needed before generating SSH keys).', 'ডোমেইন নাম example.com দাও (SSH key তৈরির আগে লাগে)।', ['ip domain-name {example.com}', 'ip domain name {example.com}'], 'The RSA key name is built from hostname and domain name.', 'RSA key-এর নাম hostname আর domain name দিয়ে তৈরি হয়।'),
    C('rsa', 'security', 'R1(config)#', 'Generate 2048-bit RSA keys for SSH.', 'SSH-এর জন্য 2048-বিট RSA key তৈরি করো।', ['crypto key generate rsa modulus {2048}', 'crypto key generate rsa general-keys modulus {2048}'], 'SSH version 2 needs keys of at least 768 bits; 2048 is recommended.', 'SSH version 2-এর জন্য কমপক্ষে 768 বিট লাগে; 2048 সুপারিশ করা হয়।'),
    C('user', 'security', 'R1(config)#', 'Create local user admin with the secret Str0ngPass.', 'Str0ngPass secret দিয়ে লোকাল ইউজার admin তৈরি করো।', ['username {admin} secret {Str0ngPass}'], 'Used by "login local" on VTY and console lines.', 'VTY আর কনসোল লাইনে "login local" এটি ব্যবহার করে।'),
    C('sshonly', 'security', 'R1(config-line)#', 'Allow only SSH (no Telnet) on these VTY lines.', 'এই VTY লাইনে শুধু SSH দাও (Telnet নয়)।', ['transport input ssh'], 'Telnet sends everything, including passwords, in clear text.', 'Telnet পাসওয়ার্ডসহ সব কিছু খোলা টেক্সটে পাঠায়।'),
    C('loginlocal', 'security', 'R1(config-line)#', 'Authenticate logins on this line with the local user database.', 'এই লাইনে লোকাল ইউজার ডাটাবেস দিয়ে লগইন যাচাই করো।', ['login local'], 'Each person gets their own username and password.', 'প্রত্যেকে নিজের ইউজারনেম আর পাসওয়ার্ড পায়।'),
    C('sshv2', 'security', 'R1(config)#', 'Allow only SSH version 2.', 'শুধু SSH version 2 অনুমোদন করো।', ['ip ssh version {2}'], 'Version 1 has known weaknesses.', 'Version 1-এ পরিচিত দুর্বলতা আছে।'),
    C('portsec', 'security', 'SW1(config-if)#', 'Turn on port security for this access port.', 'এই access পোর্টে port security চালু করো।', ['switchport port-security'], 'The port must be in access mode first.', 'আগে পোর্টটি access মোডে থাকতে হবে।'),
    C('sticky', 'security', 'SW1(config-if)#', 'Learn the connected MAC address automatically and keep it in the config.', 'যুক্ত MAC ঠিকানা নিজে শিখে কনফিগে রেখে দাও।', ['switchport port-security mac-address sticky'], 'Sticky MACs are saved when you save the running config.', 'running config সেভ করলে sticky MAC-ও সেভ হয়।'),
    C('restrict', 'security', 'SW1(config-if)#', 'On a violation, drop the frames and log it without shutting the port.', 'নিয়ম ভাঙলে ফ্রেম ফেলে দাও আর লগ করো, কিন্তু পোর্ট বন্ধ কোরো না।', ['switchport port-security violation restrict'], 'Modes: protect (drop silently), restrict (drop + log), shutdown (err-disable, default).', 'মোড: protect (চুপচাপ ফেলে), restrict (ফেলে + লগ), shutdown (err-disable, ডিফল্ট)।')
  ];

  const ONE_LETTER_OK = new Set(['terminal']);
  const IF_NAMES = [['gigabitethernet', ['g', 'gi', 'gig', 'giga', 'gigabit', 'gigabitethernet']], ['fastethernet', ['f', 'fa', 'fast', 'fastethernet']], ['serial', ['s', 'se', 'ser', 'serial']], ['loopback', ['lo', 'loop', 'loopback']], ['port-channel', ['po', 'port-channel']], ['ethernet', ['e', 'eth', 'ethernet']], ['vlan', ['vl', 'vlan']]];
  function normalizeInterface(text) {
    const m = /^([a-z-]+)\s*(\d+(?:\/\d+)*(?:\.\d+)?)$/.exec(text.toLowerCase());
    if (!m) return '';
    const hit = IF_NAMES.find(([, aliases]) => aliases.includes(m[1]));
    return hit ? hit[0] + m[2] : '';
  }
  const parsePattern = pattern => pattern.split(' ').map(token => {
    const arg = /^\{(.+)\}$/.exec(token);
    if (!arg) return {kind: 'kw', value: token.toLowerCase()};
    if (arg[1].startsWith('if:')) return {kind: 'if', value: arg[1].slice(3).toLowerCase()};
    return {kind: 'arg', value: arg[1].toLowerCase()};
  });
  function matchesPattern(input, pattern) {
    const words = String(input).trim().toLowerCase().split(/\s+/).filter(Boolean);
    const want = parsePattern(pattern);
    let i = 0;
    for (const token of want) {
      const word = words[i];
      if (word === undefined) return false;
      if (token.kind === 'kw') {
        const min = ONE_LETTER_OK.has(token.value) ? 1 : Math.min(2, token.value.length);
        if (!(token.value.startsWith(word) && word.length >= min)) return false;
        i++;
      } else if (token.kind === 'arg') {
        if (word !== token.value) return false;
        i++;
      } else {
        if (normalizeInterface(word) === token.value) { i++; continue; }
        const next = words[i + 1];
        if (next !== undefined && normalizeInterface(word + next) === token.value) { i += 2; continue; }
        return false;
      }
    }
    return i === words.length;
  }
  const displayCommand = pattern => pattern.replace(/\{if:([^}]+)\}/g, (m, v) => v.replace(/^gigabitethernet/, 'GigabitEthernet').replace(/^fastethernet/, 'FastEthernet')).replace(/[{}]/g, '');
  const checkCli = (task, input) => task.answers.some(pattern => matchesPattern(input, pattern));

  // ---------- session state (memory) and saved stats (state.tools) ----------
  let view = null; // null | 'subnet-home' | 'subnet' | 'cli-home' | 'cli' | 'cli-ref'
  let subnet = null; // {mode, level, q, answered, ok, raw, count, right, startedAt, finishedAt, mistakes}
  let cli = null; // {topic, tasks, index, answered, ok, raw, revealed, right, mistakes}
  let cliTopic = 'all', cliSearch = '';
  let clock = null;

  function stats() {
    if (typeof state === 'undefined') return {subnet: {}, cli: {}};
    state.tools = state.tools && typeof state.tools === 'object' ? state.tools : {};
    state.tools.subnet = Object.assign({answered: 0, correct: 0, streak: 0, bestStreak: 0, sprintBest: null, level: 'easy'}, state.tools.subnet || {});
    state.tools.cli = Object.assign({answered: 0, correct: 0, topics: {}}, state.tools.cli || {});
    return state.tools;
  }
  const persist = () => { try { if (typeof save === 'function') save(); } catch (e) {} };
  const rerender = (focus) => { if (typeof render === 'function') render(); if (focus) setTimeout(() => document.getElementById(focus)?.focus?.(), 0); };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : t('none'));
  const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  function startClock() {
    stopClock();
    clock = setInterval(() => {
      const el = document.getElementById('sprint-clock');
      if (!el || !subnet || subnet.mode !== 'sprint' || subnet.finishedAt) { if (!el) stopClock(); return; }
      el.textContent = mmss(Math.floor((Date.now() - subnet.startedAt) / 1000));
    }, 500);
  }
  function stopClock() { if (clock) clearInterval(clock); clock = null; }

  // ---------- rendering ----------
  const statTiles = items => `<div class="tool-stats">${items.map(([label, value]) => `<div class="tool-stat"><strong>${value}</strong><span>${label}</span></div>`).join('')}</div>`;

  function homeCards() {
    const s = stats();
    return `<div class="section-title">${t('toolsTitle')}</div><div class="tool-cards">
      <button class="card tool-card" data-tool="open-subnet"><span class="tool-icon" aria-hidden="true">/26</span><span class="tool-text"><strong>${t('subnetTitle')}</strong><span>${t('subnetIntro')}</span><span class="tool-meta">${s.subnet.answered ? `${t('answered')}: ${s.subnet.answered} · ${t('accuracy')}: ${pct(s.subnet.correct, s.subnet.answered)}` : ''}</span></span><span class="tool-go" aria-hidden="true">›</span></button>
      <button class="card tool-card" data-tool="open-cli"><span class="tool-icon mono" aria-hidden="true">#_</span><span class="tool-text"><strong>${t('cliTitle')}</strong><span>${t('cliIntro')}</span><span class="tool-meta">${s.cli.answered ? `${t('answered')}: ${s.cli.answered} · ${t('accuracy')}: ${pct(s.cli.correct, s.cli.answered)}` : `${CLI.length} ${t('commands')}`}</span></span><span class="tool-go" aria-hidden="true">›</span></button>
      ${window.CCNA_LABS ? `<button class="card tool-card" data-lab="open-list"><span class="tool-icon lab-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="7" cy="16" r="4"/><circle cx="25" cy="8" r="4"/><circle cx="25" cy="24" r="4"/><path d="M11 15l10-5M11 17l10 5"/></svg></span><span class="tool-text"><strong>${L('Network labs', 'নেটওয়ার্ক ল্যাব')}</strong><span>${L('Configure routers and switches in a live topology, then test with ping.', 'লাইভ টপোলজিতে রাউটার আর সুইচ কনফিগার করো, তারপর ping দিয়ে পরীক্ষা করো।')}</span><span class="tool-meta">${CCNA_LABS.doneCount()}/${CCNA_LABS.count()} ${L('labs completed', 'ল্যাব সম্পূর্ণ')}</span></span><span class="tool-go" aria-hidden="true">›</span></button>` : ''}
    </div>`;
  }

  function renderSubnetHome() {
    const s = stats().subnet, best = s.sprintBest;
    return `<section class="card"><button class="back-link" data-tool="close">${t('back')}</button><h2>${t('subnetTitle')}</h2><p class="muted">${t('subnetIntro')}</p>
      ${statTiles([[t('answered'), s.answered], [t('accuracy'), pct(s.correct, s.answered)], [t('bestStreak'), s.bestStreak], [t('sprintBest'), best ? `${best.score}/10 · ${mmss(best.seconds)}` : t('none')]])}
      <div class="field">${t('level')}<div class="segmented tool-level" role="radiogroup">${[['easy', t('levelEasy')], ['all', t('levelAll')]].map(([v, label]) => `<button type="button" role="radio" aria-checked="${s.level === v}" class="${s.level === v ? 'on' : ''}" data-tool="subnet-level" data-value="${v}">${label}</button>`).join('')}</div></div>
      <div class="stack"><button class="primary full" data-tool="subnet-start" data-value="practice">${t('practice')}</button><button class="secondary full" data-tool="subnet-start" data-value="sprint">⏱ ${t('sprint')}</button></div></section>`;
  }

  function renderSubnetQuestion() {
    const s = stats().subnet, q = subnet.q;
    if (subnet.finishedAt) {
      const seconds = Math.round((subnet.finishedAt - subnet.startedAt) / 1000);
      return `<section class="card"><button class="back-link" data-tool="open-subnet">${t('backTool')}</button><h2>${t('sprintDone')}${subnet.isBest && subnet.right > 0 ? ` · <span class="tool-best">${t('newBest')}</span>` : ''}</h2>
        ${statTiles([[t('score'), `${subnet.right}/10`], [t('time'), mmss(seconds)], [t('sprintBest'), s.sprintBest ? `${s.sprintBest.score}/10 · ${mmss(s.sprintBest.seconds)}` : t('none')]])}
        ${subnet.mistakes.length ? `<h3>${t('review')}</h3><ol class="tool-review">${subnet.mistakes.map(m => `<li><span>${m.prompt}</span><span class="tool-review-ans">${t('answerIs')}: <code>${h(m.answer === 'yes' ? t('yes') : m.answer === 'no' ? t('no') : m.answer)}</code></span></li>`).join('')}</ol>` : ''}
        <div class="stack"><button class="primary full" data-tool="subnet-start" data-value="sprint" id="tool-again">${t('again')}</button><button class="plain full" data-tool="open-subnet">${t('backTool')}</button></div></section>`;
    }
    const head = subnet.mode === 'sprint'
      ? `<span class="pill">${t('question')} ${subnet.count + 1} ${t('of')} 10</span><span class="pill mono" id="sprint-clock">${mmss(Math.floor((Date.now() - subnet.startedAt) / 1000))}</span>`
      : `<span class="pill">🔥 ${t('streak')} ${s.streak}</span><span class="pill">${t('accuracy')} ${pct(s.correct, s.answered)}</span>`;
    const answerLabel = q.answer === 'yes' ? t('yes') : q.answer === 'no' ? t('no') : q.answer;
    const feedback = subnet.answered ? `<div class="tool-feedback ${subnet.ok ? 'good' : 'bad'}" role="status"><strong>${subnet.ok ? '✓ ' + t('correct') : '✗ ' + t('wrong')}</strong> ${t('answerIs')}: <code>${h(answerLabel)}</code>${!subnet.ok && subnet.raw ? ` <span class="muted">(${t('youTyped')}: ${h(subnet.raw)})</span>` : ''}</div><details class="tool-steps" ${subnet.ok ? '' : 'open'}><summary>${t('steps')}</summary><ol>${q.steps.map(x => `<li>${h(x)}</li>`).join('')}</ol></details>` : '';
    const control = q.input === 'yesno'
      ? (subnet.answered ? '' : `<div class="row tool-yesno"><button type="button" class="secondary" data-tool="subnet-yesno" data-value="yes">${t('yes')}</button><button type="button" class="secondary" data-tool="subnet-yesno" data-value="no">${t('no')}</button></div>`)
      : `<input id="subnet-input" class="tool-input mono" name="answer" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="decimal" placeholder="${h(q.placeholder)}" value="${h(subnet.raw || '')}" ${subnet.answered ? 'readonly' : ''} aria-label="${t('answerIs')}">`;
    return `<section class="card tool-question"><div class="row between wrap"><button class="back-link" data-tool="open-subnet">${t('backTool')}</button><div class="row">${head}</div></div>
      <p class="tool-prompt">${q.prompt}</p>
      <form id="subnet-form" novalidate>${control}${feedback}
      <div class="tool-actions">${subnet.answered ? `<button class="primary full" type="submit" id="tool-next">${t('next')} →</button>` : (q.input === 'yesno' ? '' : `<button class="primary full" type="submit">${t('check')}</button>`)}</div></form>
      <p class="kbd-hint">⌨ ${t('kbd')}</p></section>`;
  }

  function renderCliHome() {
    const s = stats().cli;
    const chip = (id, label) => { const st = s.topics[id]; const count = id === 'all' ? CLI.length : CLI.filter(x => x.topic === id).length; return `<button type="button" class="chip ${cliTopic === id ? 'on' : ''}" aria-pressed="${cliTopic === id}" data-tool="cli-topic" data-value="${id}">${label} <span class="muted">${count}${st && st.answered ? ` · ${pct(st.correct, st.answered)}` : ''}</span></button>`; };
    return `<section class="card"><button class="back-link" data-tool="close">${t('back')}</button><h2>${t('cliTitle')}</h2><p class="muted">${t('cliIntro')}</p>
      ${statTiles([[t('answered'), s.answered], [t('accuracy'), pct(s.correct, s.answered)], [t('commands'), CLI.length]])}
      <div class="chip-row tool-topics">${chip('all', t('allTopics'))}${CLI_TOPICS.map(([id, en, bn]) => chip(id, L(en, bn))).join('')}</div>
      <div class="stack"><button class="primary full" data-tool="cli-start">${t('cliStart')}</button><button class="secondary full" data-tool="cli-ref">${t('cliReference')}</button></div></section>`;
  }

  function renderCliTask() {
    if (cli.index >= cli.tasks.length) {
      return `<section class="card"><button class="back-link" data-tool="open-cli">${t('backTool')}</button><h2>${t('cliDone')}</h2>
        ${statTiles([[t('score'), `${cli.right}/${cli.tasks.length}`], [t('accuracy'), pct(cli.right, cli.tasks.length)]])}
        ${cli.mistakes.length ? `<h3>${t('review')}</h3><ol class="tool-review">${cli.mistakes.map(m => `<li><span>${h(L(m.en, m.bn))}</span><span class="tool-review-ans"><code>${h(m.prompt)} ${h(displayCommand(m.answers[0]))}</code></span></li>`).join('')}</ol>` : ''}
        <div class="stack"><button class="primary full" data-tool="cli-start" id="tool-again">${t('again')}</button><button class="plain full" data-tool="open-cli">${t('backTool')}</button></div></section>`;
    }
    const task = cli.tasks[cli.index], expected = displayCommand(task.answers[0]);
    const feedback = cli.answered ? `<div class="tool-feedback ${cli.ok ? 'good' : 'bad'}" role="status"><strong>${cli.ok ? '✓ ' + t('correct') : cli.revealed ? t('revealed') : '✗ ' + t('wrong')}</strong> <code>${h(expected)}</code>${!cli.ok && cli.raw && !cli.revealed ? `<div class="muted">${t('youTyped')}: <code>${h(cli.raw)}</code></div>` : ''}<p>${h(L(task.why, task.whyBn))}</p></div>` : (cli.hint ? `<div class="tool-feedback info">${t('hintFirst')}: <code>${h(expected.split(' ')[0])} …</code></div>` : '');
    return `<section class="card tool-question"><div class="row between wrap"><button class="back-link" data-tool="open-cli">${t('backTool')}</button><span class="pill">${cli.index + 1} ${t('of')} ${cli.tasks.length}</span></div>
      <p class="tool-task"><span class="eyebrow">${t('task')} · ${h(L(...CLI_TOPICS.find(x => x[0] === task.topic).slice(1)))}</span>${h(L(task.en, task.bn))}</p>
      <form id="cli-form" novalidate><label class="term"><span class="term-prompt">${h(task.prompt)}</span><input id="cli-input" name="command" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${t('cliPlaceholder')}" value="${h(cli.raw || '')}" ${cli.answered ? 'readonly' : ''} aria-label="${t('cliPlaceholder')}"></label>${feedback}
      <div class="tool-actions">${cli.answered ? `<button class="primary full" type="submit" id="tool-next">${t('next')} →</button>` : `<button class="primary" type="submit">${t('check')}</button><button class="plain" type="button" data-tool="cli-hint">${t('hint')}</button><button class="plain" type="button" data-tool="cli-reveal">${t('showAnswer')}</button>`}</div></form>
      <p class="kbd-hint">⌨ ${t('cliKbd')}</p></section>`;
  }

  function renderCliReference() {
    const q = cliSearch.trim().toLowerCase();
    const groups = CLI_TOPICS.map(([id, en, bn]) => {
      const items = CLI.filter(x => x.topic === id && (!q || [x.en, x.bn, x.prompt, ...x.answers.map(displayCommand)].join(' ').toLowerCase().includes(q)));
      if (!items.length) return '';
      return `<h3 class="ref-topic">${h(L(en, bn))}</h3><div class="ref-list">${items.map(x => `<div class="ref-item"><code class="ref-cmd"><span class="term-prompt">${h(x.prompt)}</span> ${h(displayCommand(x.answers[0]))}</code><span>${h(L(x.en, x.bn))}</span><span class="muted small">${h(L(x.why, x.whyBn))}</span></div>`).join('')}</div>`;
    }).join('');
    return `<section class="card"><button class="back-link" data-tool="open-cli">${t('backTool')}</button><h2>${t('cliReference')}</h2>
      <input class="search" id="cli-search" type="search" placeholder="${t('searchCommands')}" value="${h(cliSearch)}" autocomplete="off">
      <div id="cli-ref-results">${groups || `<div class="empty">${t('noMatch')}</div>`}</div></section>`;
  }

  function renderTool() {
    if (view === 'subnet-home') return renderSubnetHome();
    if (view === 'subnet') return renderSubnetQuestion();
    if (view === 'cli-home') return renderCliHome();
    if (view === 'cli') return renderCliTask();
    if (view === 'cli-ref') return renderCliReference();
    return '';
  }

  // ---------- actions ----------
  function newSubnetQuestion() { subnet.q = makeSubnetQuestion(subnet.level); subnet.answered = false; subnet.ok = false; subnet.raw = ''; }
  function answerSubnet(raw) {
    const s = stats().subnet, q = subnet.q;
    if (subnet.answered) return;
    if (q.input !== 'yesno' && !String(raw).trim()) { document.getElementById('subnet-input')?.focus(); return; }
    subnet.raw = String(raw).trim();
    subnet.ok = checkSubnetAnswer(q, raw);
    subnet.answered = true;
    s.answered++;
    if (subnet.ok) { s.correct++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); subnet.right++; }
    else { s.streak = 0; subnet.mistakes.push({prompt: q.prompt, answer: q.answer}); }
    persist();
    rerender('tool-next');
  }
  function nextSubnet() {
    if (subnet.mode === 'sprint') {
      subnet.count++;
      if (subnet.count >= 10) {
        subnet.finishedAt = Date.now(); stopClock();
        const s = stats().subnet, seconds = Math.round((subnet.finishedAt - subnet.startedAt) / 1000), best = s.sprintBest;
        subnet.isBest = !best || subnet.right > best.score || (subnet.right === best.score && seconds < best.seconds);
        if (subnet.isBest) s.sprintBest = {score: subnet.right, seconds, date: new Date().toISOString().slice(0, 10)};
        persist();
        rerender('tool-again');
        return;
      }
    }
    newSubnetQuestion();
    rerender('subnet-input');
  }
  function shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function startCli() {
    const pool = CLI.filter(x => cliTopic === 'all' || x.topic === cliTopic);
    cli = {tasks: shuffle(pool).slice(0, 10), index: 0, answered: false, ok: false, raw: '', revealed: false, hint: false, right: 0, mistakes: []};
    view = 'cli';
  }
  function recordCli(task, ok) {
    const s = stats().cli;
    s.answered++; if (ok) s.correct++;
    const tp = s.topics[task.topic] = Object.assign({answered: 0, correct: 0}, s.topics[task.topic] || {});
    tp.answered++; if (ok) tp.correct++;
    persist();
  }
  function answerCli(raw) {
    const task = cli.tasks[cli.index];
    if (cli.answered) return;
    if (!String(raw).trim()) { document.getElementById('cli-input')?.focus(); return; }
    cli.raw = String(raw).trim().replace(/\s+/g, ' ');
    cli.ok = checkCli(task, cli.raw);
    cli.answered = true;
    if (cli.ok) cli.right++; else cli.mistakes.push(task);
    recordCli(task, cli.ok);
    rerender('tool-next');
  }

  document.addEventListener('click', event => {
    const el = event.target.closest?.('[data-tool]');
    if (!el) return;
    const action = el.dataset.tool, value = el.dataset.value;
    if (action === 'open-subnet') { view = 'subnet-home'; subnet = null; stopClock(); rerender(); window.scrollTo?.(0, 0); }
    else if (action === 'open-cli') { view = 'cli-home'; cli = null; rerender(); window.scrollTo?.(0, 0); }
    else if (action === 'close') { view = null; subnet = null; cli = null; stopClock(); rerender(); window.scrollTo?.(0, 0); }
    else if (action === 'subnet-level') { stats().subnet.level = value === 'all' ? 'all' : 'easy'; persist(); rerender(); }
    else if (action === 'subnet-start') {
      subnet = {mode: value === 'sprint' ? 'sprint' : 'practice', level: stats().subnet.level, count: 0, right: 0, startedAt: Date.now(), finishedAt: 0, mistakes: []};
      newSubnetQuestion(); view = 'subnet';
      if (subnet.mode === 'sprint') startClock();
      rerender('subnet-input'); window.scrollTo?.(0, 0);
    }
    else if (action === 'subnet-yesno') answerSubnet(value);
    else if (action === 'cli-topic') { cliTopic = value; rerender(); }
    else if (action === 'cli-start') { startCli(); rerender('cli-input'); window.scrollTo?.(0, 0); }
    else if (action === 'cli-ref') { view = 'cli-ref'; rerender('cli-search'); window.scrollTo?.(0, 0); }
    else if (action === 'cli-hint') { cli.hint = true; const raw = document.getElementById('cli-input')?.value || ''; cli.raw = raw; rerender('cli-input'); }
    else if (action === 'cli-reveal') { const task = cli.tasks[cli.index]; cli.answered = true; cli.ok = false; cli.revealed = true; cli.raw = ''; cli.mistakes.push(task); recordCli(task, false); rerender('tool-next'); }
  });

  document.addEventListener('submit', event => {
    const form = event.target;
    if (form.id === 'subnet-form') {
      event.preventDefault();
      if (!subnet || subnet.finishedAt) return;
      if (subnet.answered) nextSubnet(); else answerSubnet(form.elements.answer?.value ?? '');
    } else if (form.id === 'cli-form') {
      event.preventDefault();
      if (!cli) return;
      if (cli.answered) advanceCli();
      else answerCli(form.elements.command?.value ?? '');
    }
  });

  document.addEventListener('input', event => {
    if (event.target?.id !== 'cli-search') return;
    cliSearch = event.target.value;
    const box = document.getElementById('cli-ref-results');
    if (box) { const tmp = document.createElement('div'); tmp.innerHTML = renderCliReference(); box.innerHTML = tmp.querySelector('#cli-ref-results').innerHTML; }
  });

  function advanceCli() { cli.index++; cli.answered = false; cli.ok = false; cli.raw = ''; cli.revealed = false; cli.hint = false; rerender(cli.index >= cli.tasks.length ? 'tool-again' : 'cli-input'); }

  // Keyboard: y / n answer yes-no questions; Enter moves on after an answer even before the Next button has focus.
  document.addEventListener('keydown', event => {
    if (!view || event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = event.target?.tagName || '';
    if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(tag)) return;
    const k = event.key.toLowerCase();
    if (view === 'subnet' && subnet && !subnet.finishedAt) {
      if (!subnet.answered && subnet.q?.input === 'yesno' && (k === 'y' || k === 'n')) { event.preventDefault(); answerSubnet(k === 'y' ? 'yes' : 'no'); }
      else if (subnet.answered && k === 'enter') { event.preventDefault(); nextSubnet(); }
    } else if (view === 'cli' && cli && cli.answered && cli.index < cli.tasks.length && k === 'enter') { event.preventDefault(); advanceCli(); }
  });

  window.CCNA_TOOLS = {
    active: () => Boolean(view),
    render: renderTool,
    homeCards,
    reset: () => { view = null; subnet = null; cli = null; stopClock(); },
    open: (which, query = '') => { stopClock(); if (which === 'cli-ref') { view = 'cli-ref'; cliSearch = String(query); } else if (which === 'subnet') view = 'subnet-home'; else if (which === 'cli') view = 'cli-home'; },
    _test: {ipToInt, intToIp, maskOf, networkOf, broadcastOf, usable, prefixForHosts, makeSubnetQuestion, checkSubnetAnswer, matchesPattern, checkCli, normalizeInterface, displayCommand, CLI, CLI_TOPICS, validIp, setRandom: fn => { rand = fn; }}
  };
})();
