// Website landing page: an editorial "shelf" of seven volumes (the five exam domains, labs and review).
// Shown on the website to signed-out first-time visitors; the Android app goes straight to sign-in.
// Uses state, tr, esc, PATH, ALL_QUESTIONS, MOCK_BANK, MOCK_QUOTAS, accountInfo and render from app.js.
(function () {
  'use strict';
  const T = {
    en: {
      edition: 'CCNA 200-301 v2.0 · Edition 2026', yourShelf: 'Your shelf', shelfMine: 'Your progress in each volume · tap one to open', ready: 'ready', labsWord: 'labs', due: 'due', mastered: 'mastered', backApp: '← Back to the app', cont: 'Continue studying', ctaIn: 'Pick up your next volume.', ctaInText: 'Your progress is saved to your account, on the web and in the Android app.', signIn: 'Sign in', start: 'Start studying free', android: 'Android app',
      eyebrow: 'A free study companion · Bangla and English',
      title: 'Pass the CCNA, one volume at a time.',
      lede: 'A complete study plan for Cisco’s CCNA: 80 lessons in order, practice that adapts to you, hands-on router and switch labs, and timed mock exams. Free, in Bangla and English, on the web and Android.',
      shelf: 'The collection', shelfNote: 'Seven volumes · tap one to look inside',
      vol: 'Volume', weight: 'Exam weight', lessons: 'Lessons', questions: 'Practice questions', labs: 'Labs', includes: 'Includes',
      close: 'Close', features: 'What’s inside', of: 'of', stats: ['lessons', 'practice questions', 'hands-on labs', 'mock-exam questions'],
      cta: 'Start your first volume today.', ctaText: 'Create a free account and your progress follows you between the website and the Android app.',
      fine: 'Free study companion. Not affiliated with or endorsed by Cisco Systems. CCNA is a trademark of Cisco Systems, Inc. Lesson videos are by their original creators and open on YouTube.',
      vols: [
        ['Foundations', 'Network Infrastructure & Connectivity', 'Cables, IPv4 and IPv6 addressing, subnetting, TCP/UDP, wireless basics and cloud.'],
        ['Switching', 'Switching & Network Access', 'Ethernet switching, VLANs and trunks, spanning tree, EtherChannel and wireless LANs.'],
        ['Routing', 'IP Routing', 'Routing tables, static routes, OSPF, first-hop redundancy and IPv6 routing.'],
        ['Services & Security', 'Network Services & Security', 'DHCP, DNS, NAT, NTP, SNMP, ACLs, SSH, port security and AAA.'],
        ['AI & Operations', 'AI, Operations & Management', 'Automation, REST APIs, JSON, Ansible, controllers and AI-assisted operations.'],
        ['Labs', 'Network Labs', 'Configure routers and switches in a realistic IOS console, then prove it works with ping.'],
        ['Review', 'Smart Review', 'Spaced repetition, a mistake notebook, saved questions and a readiness score for every domain.']
      ],
      feats: [
        ['Exam readiness', 'One score for each exam domain, weighted like the real test, plus a clear “study next” pick every day.'],
        ['Hands-on labs', 'A realistic IOS console: VLANs, OSPF, NAT, IPv6, port security, spanning tree and troubleshooting.'],
        ['Spaced repetition', 'Grade each card Again, Hard, Good or Easy and it returns right before you would forget it.'],
        ['Timed mock exams', 'Forty fresh questions from the mock bank, balanced across the blueprint, with a full answer review.'],
        ['Bangla and English', 'Switch language any time. Progress syncs between devices and the app keeps working offline.']
      ]
    },
    bn: {
      edition: 'CCNA 200-301 v2.0 · সংস্করণ ২০২৬', yourShelf: 'তোমার তাক', shelfMine: 'প্রতিটি খণ্ডে তোমার অগ্রগতি · খুলতে একটিতে ট্যাপ করো', ready: 'প্রস্তুত', labsWord: 'ল্যাব', due: 'বাকি', mastered: 'আয়ত্তে', backApp: '← অ্যাপে ফিরে যাও', cont: 'পড়া চালিয়ে যাও', ctaIn: 'পরের খণ্ডটি হাতে নাও।', ctaInText: 'তোমার অগ্রগতি তোমার অ্যাকাউন্টে সেভ থাকে, ওয়েবে আর Android অ্যাপে।', signIn: 'লগইন', start: 'বিনামূল্যে পড়া শুরু করো', android: 'Android অ্যাপ',
      eyebrow: 'বিনামূল্যের পড়ার সঙ্গী · বাংলা ও ইংরেজি',
      title: 'CCNA পাস করো, এক খণ্ড এক খণ্ড করে।',
      lede: 'Cisco CCNA-র পূর্ণ পড়ার পরিকল্পনা: ক্রম অনুযায়ী ৮০টি অধ্যায়, তোমার মতো করে মানিয়ে নেওয়া অনুশীলন, রাউটার ও সুইচের হাতে-কলমে ল্যাব, আর সময়ভিত্তিক মক পরীক্ষা। বিনামূল্যে, বাংলা ও ইংরেজিতে, ওয়েব আর Android-এ।',
      shelf: 'সংগ্রহ', shelfNote: 'সাতটি খণ্ড · ভেতরে দেখতে একটিতে ট্যাপ করো',
      vol: 'খণ্ড', weight: 'পরীক্ষায় অংশ', lessons: 'অধ্যায়', questions: 'অনুশীলনের প্রশ্ন', labs: 'ল্যাব', includes: 'যা আছে',
      close: 'বন্ধ', features: 'ভেতরে যা আছে', of: '/', stats: ['অধ্যায়', 'অনুশীলনের প্রশ্ন', 'হাতে-কলমে ল্যাব', 'মক পরীক্ষার প্রশ্ন'],
      cta: 'আজই প্রথম খণ্ড শুরু করো।', ctaText: 'বিনামূল্যে অ্যাকাউন্ট খোলো; তোমার অগ্রগতি ওয়েবসাইট আর Android অ্যাপে একসাথে থাকবে।',
      fine: 'বিনামূল্যের পড়ার সঙ্গী। Cisco Systems-এর সাথে যুক্ত বা তাদের অনুমোদিত নয়। CCNA হলো Cisco Systems, Inc.-এর ট্রেডমার্ক। অধ্যায়ের ভিডিওগুলো মূল নির্মাতাদের এবং YouTube-এ খোলে।',
      vols: [
        ['অবকাঠামো', 'নেটওয়ার্ক অবকাঠামো ও সংযোগ', 'কেবল, IPv4 ও IPv6 ঠিকানা, subnetting, TCP/UDP, wireless-এর ভিত্তি আর cloud।'],
        ['Switching', 'Switching ও নেটওয়ার্ক অ্যাক্সেস', 'Ethernet switching, VLAN ও trunk, spanning tree, EtherChannel আর wireless LAN।'],
        ['রাউটিং', 'IP রাউটিং', 'রাউটিং টেবিল, static route, OSPF, first-hop redundancy আর IPv6 রাউটিং।'],
        ['সার্ভিস ও নিরাপত্তা', 'নেটওয়ার্ক সার্ভিস ও নিরাপত্তা', 'DHCP, DNS, NAT, NTP, SNMP, ACL, SSH, port security আর AAA।'],
        ['AI ও অপারেশন', 'AI, অপারেশন ও ব্যবস্থাপনা', 'Automation, REST API, JSON, Ansible, controller আর AI-সহায়তায় অপারেশন।'],
        ['ল্যাব', 'নেটওয়ার্ক ল্যাব', 'আসলের মতো IOS কনসোলে রাউটার আর সুইচ কনফিগার করো, তারপর ping দিয়ে প্রমাণ করো।'],
        ['রিভিউ', 'স্মার্ট রিভিউ', 'Spaced repetition, ভুলের খাতা, সেভ করা প্রশ্ন আর প্রতিটি বিভাগের প্রস্তুতির স্কোর।']
      ],
      feats: [
        ['পরীক্ষার প্রস্তুতি', 'প্রতিটি পরীক্ষার বিভাগের আলাদা স্কোর, আসল পরীক্ষার মতো ওজনে, আর প্রতিদিন পরিষ্কার “এরপর পড়ো” পরামর্শ।'],
        ['হাতে-কলমে ল্যাব', 'আসলের মতো IOS কনসোল: VLAN, OSPF, NAT, IPv6, port security, spanning tree আর সমস্যা সমাধান।'],
        ['Spaced repetition', 'প্রতিটি কার্ডকে আবার, কঠিন, ঠিক আছে বা সহজ দাও; ভুলে যাওয়ার ঠিক আগে কার্ডটি ফিরে আসবে।'],
        ['সময়ভিত্তিক মক পরীক্ষা', 'মক ব্যাংক থেকে চল্লিশটি নতুন প্রশ্ন, সিলেবাস অনুযায়ী ভাগ করা, পুরো উত্তর রিভিউসহ।'],
        ['বাংলা ও ইংরেজি', 'যেকোনো সময় ভাষা বদলাও। অগ্রগতি সব ডিভাইসে sync হয়, আর অ্যাপ অফলাইনেও চলে।']
      ]
    }
  };
  const lang = () => (typeof state !== 'undefined' && state.lang === 'en' ? 'en' : 'bn');
  const t = k => T[lang()][k] ?? T.en[k];
  const h = v => (typeof esc === 'function' ? esc(v) : String(v));
  const num = n => { const s = Number(n).toLocaleString('en-US'); return lang() === 'bn' ? s.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : s; };
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const HEIGHTS = [86, 74, 80, 92, 77, 84, 89];
  const APK = 'https://github.com/Ahmed252832/ccna-companion/releases/latest/download/CCNA-Companion.apk';
  const isWeb = () => typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
  let dismissed = false, open = -1, inApp = false;
  const signedIn = () => typeof accountInfo !== 'undefined' && (accountInfo.signedIn || !accountInfo.enabled) && typeof state !== 'undefined' && state.ready;
  const seen = () => { try { return localStorage.getItem('ccna-landing-seen') === '1'; } catch (e) { return false; } };
  const markSeen = () => { dismissed = true; try { localStorage.setItem('ccna-landing-seen', '1'); } catch (e) {} };

  function counts() {
    const domainOf = window.CCNA_READY?._test?.domainOf;
    const byDomain = [0, 0, 0, 0, 0, 0], qByDomain = [0, 0, 0, 0, 0, 0];
    if (domainOf) {
      const dom = {};
      for (const p of PATH) { dom[p.id] = domainOf(p); byDomain[dom[p.id]]++; }
      for (const q of ALL_QUESTIONS) qByDomain[dom[q.topic] || 0]++;
    }
    const quotas = typeof MOCK_QUOTAS !== 'undefined' ? MOCK_QUOTAS : {1: 10, 2: 10, 3: 8, 4: 8, 5: 4};
    const total = Object.values(quotas).reduce((a, b) => a + b, 0);
    return {byDomain, qByDomain, weight: d => Math.round((quotas[d] || 0) / total * 100), labs: window.CCNA_LABS?.count?.() || 0, lessons: PATH.length, questions: ALL_QUESTIONS.length, mock: typeof MOCK_BANK !== 'undefined' ? MOCK_BANK.length : 0};
  }

  function detail(i, c) {
    const [, full, text] = t('vols')[i];
    const rows = i < 5
      ? [[t('weight'), `${num(c.weight(i + 1))}%`], [t('lessons'), num(c.byDomain[i + 1])], [t('questions'), num(c.qByDomain[i + 1])]]
      : i === 5 ? [[t('labs'), num(c.labs)], [t('includes'), 'VLAN · OSPF · NAT · IPv6 · STP · ACL']] : [[t('questions'), num(c.questions)], [t('includes'), lang() === 'en' ? 'Forecast · notebook · readiness' : 'পূর্বাভাস · খাতা · প্রস্তুতি']];
    return `<div class="lp-detail" role="region" aria-live="polite" style="--spine:var(--vol${i + 1})"><div class="lp-detail-head"><div><p class="lp-eyebrow">${t('vol')} ${ROMAN[i]}</p><h3>${h(full)}</h3></div><button class="lp-x" data-landing="close" aria-label="${t('close')}">×</button></div><p class="lp-detail-text">${h(text)}</p><dl class="lp-dl">${rows.map(([k, v]) => `<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join('')}</dl></div>`;
  }

  function renderLanding() {
    const c = counts(), vols = t('vols'), mine = inApp && signedIn();
    const qRounded = c.questions >= 1000 ? `${num(Math.floor(c.questions / 100) * 100)}+` : num(c.questions);
    return `<div class="lp">
      <header class="lp-bar"><span class="lp-mark">${typeof ICON !== 'undefined' ? ICON.logo : ''}<span>CCNA Companion</span></span><span class="lp-edition">${h(t('edition'))}</span><span class="lp-bar-actions"><button class="lp-link" data-action="language">${state.lang === 'bn' ? 'English' : 'বাংলা'}</button>${mine ? `<button class="lp-link strong" data-landing="exit">${h(t('backApp'))}</button>` : `<button class="lp-link strong" data-action="auth-mode" data-mode="signin">${h(t('signIn'))}</button>`}</span></header>
      <section class="lp-hero">
        <p class="lp-eyebrow">${h(t('eyebrow'))}</p>
        <h1 class="lp-title">${h(t('title'))}</h1>
        <div class="lp-hero-row"><p class="lp-lede">${h(t('lede'))}</p><div class="lp-cta">${mine ? `<button class="lp-btn primary-lp" data-landing="exit-today">${h(t('cont'))} →</button>` : `<button class="lp-btn primary-lp" data-action="auth-mode" data-mode="signup">${h(t('start'))} →</button><button class="lp-btn ghost-lp" data-action="auth-mode" data-mode="signin">${h(t('signIn'))}</button>`}${isWeb() ? `<button class="lp-btn ghost-lp" data-action="open" data-url="${APK}">⬇ ${h(t('android'))}</button>` : ''}</div></div>
      </section>
      <section class="lp-shelf-wrap" aria-label="${h(t('shelf'))}">
        <div class="lp-shelf-head"><p class="lp-eyebrow">${h(t('shelf'))}</p><p class="lp-note">${h(t('shelfNote'))}</p></div>
        <div class="lp-shelf" role="list">${vols.map(([short], i) => `<button class="lp-spine ${open === i ? 'open' : ''} ${i === 2 ? 'light' : ''}" role="listitem" style="--spine:var(--vol${i + 1});--h:${HEIGHTS[i]}%" data-landing="vol" data-value="${i}" aria-expanded="${open === i}"><span class="lp-frame" aria-hidden="true"></span><span class="lp-motif m${i}" aria-hidden="true"></span><span class="lp-spine-text"><small>${t('vol')} ${ROMAN[i]}</small><strong class="${short.length > 12 ? 'long' : ''}">${h(short)}</strong></span></button>`).join('')}</div>
        <div class="lp-ground" aria-hidden="true"></div>
        ${open >= 0 ? detail(open, c) : ''}
      </section>
      <section class="lp-stats">${[c.lessons, qRounded, c.labs, c.mock].map((n, i) => `<div><strong>${typeof n === 'number' ? num(n) : n}</strong><span>${h(t('stats')[i])}</span></div>`).join('')}</section>
      <section class="lp-feats"><p class="lp-eyebrow">${h(t('features'))}</p>${t('feats').map(([title, text], i) => `<article class="lp-feat"><span class="lp-feat-num">${num(String(i + 1).padStart(2, '0'))} ${t('of')} ${num('05')}</span><h3>${h(title)}</h3><p>${h(text)}</p></article>`).join('')}</section>
      <section class="lp-final"><h2>${h(t(mine ? 'ctaIn' : 'cta'))}</h2><p>${h(t(mine ? 'ctaInText' : 'ctaText'))}</p><div class="lp-cta">${mine ? `<button class="lp-btn primary-lp" data-landing="exit-today">${h(t('cont'))} →</button>` : `<button class="lp-btn primary-lp" data-action="auth-mode" data-mode="signup">${h(t('start'))} →</button><button class="lp-btn ghost-lp" data-action="auth-mode" data-mode="signin">${h(t('signIn'))}</button>`}</div></section>
      <footer class="lp-foot"><p>${h(t('fine'))}</p></footer>
    </div>`;
  }

  function shelfCard() {
    const r = window.CCNA_READY?.compute?.();
    if (!r) return '';
    const labs = window.CCNA_LABS?.all?.() || [], labsDone = labs.filter(l => l.done).length;
    const rc = window.CCNA_REVIEW?._test?.counts?.() || {mastered: 0, learning: 0};
    const due = typeof dueQuestions === 'function' ? dueQuestions().length : 0;
    const vals = [...r.domains.map(d => ({p: Math.round(d.score * 100), label: `${num(Math.round(d.score * 100))}% ${t('ready')}`})),
      {p: labs.length ? Math.round(labsDone / labs.length * 100) : 0, label: `${num(labsDone)}/${num(labs.length)} ${t('labsWord')}`},
      {p: rc.mastered + rc.learning ? Math.round(rc.mastered / (rc.mastered + rc.learning) * 100) : 0, label: due ? `${num(due)} ${t('due')}` : `${num(rc.mastered)} ${t('mastered')}`}];
    return `<section class="card shelf-card"><div class="lp-shelf-head"><p class="lp-eyebrow">${h(t('yourShelf'))}</p><p class="lp-note">${h(t('shelfMine'))}</p></div>
      <div class="lp-shelf mine" role="list">${t('vols').map(([short], i) => `<button class="lp-spine ${i === 2 ? 'light' : ''}" role="listitem" style="--spine:var(--vol${i + 1});--h:${HEIGHTS[i]}%;--p:${Math.max(0, Math.min(100, vals[i].p))}%" data-shelf="vol" data-value="${i}" aria-label="${h(`${t('vol')} ${ROMAN[i]}: ${short}, ${vals[i].label}`)}"><span class="lp-fill" aria-hidden="true"></span><span class="lp-frame" aria-hidden="true"></span><span class="lp-motif m${i}" aria-hidden="true"></span><span class="lp-spine-text"><small>${t('vol')} ${ROMAN[i]}</small><strong class="${short.length > 12 ? 'long' : ''}">${h(short)}</strong><em>${h(vals[i].label)}</em></span></button>`).join('')}</div><div class="lp-ground" aria-hidden="true"></div></section>`;
  }
  document.addEventListener('click', event => {
    const sh = event.target.closest?.('[data-shelf]');
    if (sh) {
      const i = Number(sh.dataset.value);
      for (const m of [window.CCNA_TOOLS, window.CCNA_LABS, window.CCNA_REVIEW, window.CCNA_GAMIFY]) m?.reset?.();
      if (i < 5) { tab = 'today'; window.CCNA_READY?.open?.(); render(); setTimeout(() => { const row = document.querySelectorAll('.domain-row')[i]; if (row) { row.open = true; row.scrollIntoView?.({behavior: 'smooth', block: 'center'}); } }, 40); return; }
      if (i === 5) { tab = 'practice'; window.CCNA_LABS?.open?.(); }
      else tab = 'practice';
      render(); window.scrollTo?.(0, 0);
      return;
    }
    const el = event.target.closest?.('[data-landing]');
    if (el) {
      const a = el.dataset.landing;
      if (a === 'vol') { const i = Number(el.dataset.value); open = open === i ? -1 : i; render_(); if (open >= 0) setTimeout(() => document.querySelector('.lp-detail')?.scrollIntoView?.({behavior: 'smooth', block: 'nearest'}), 30); }
      else if (a === 'close') { open = -1; render_(); }
      else if (a === 'about') { inApp = true; open = -1; tab = 'settings'; render_(); window.scrollTo?.(0, 0); }
      else if (a === 'exit') { inApp = false; render_(); window.scrollTo?.(0, 0); }
      else if (a === 'exit-today') { inApp = false; tab = 'today'; render_(); window.scrollTo?.(0, 0); }
      else if (a === 'show') { dismissed = false; try { localStorage.removeItem('ccna-landing-seen'); } catch (e) {} open = -1; render_(); window.scrollTo?.(0, 0); }
      return;
    }
    // Choosing sign in or sign up from the landing page moves on to the account form.
    if (event.target.closest?.('.lp [data-action="auth-mode"]')) { markSeen(); setTimeout(() => window.scrollTo?.(0, 0), 0); }
  }, true);
  const render_ = () => { if (typeof render === 'function') render(); };

  window.CCNA_LANDING = {
    active: () => isWeb() && !dismissed && !seen() && typeof accountInfo !== 'undefined' && !accountInfo.signedIn && !accountInfo.recovery,
    available: () => isWeb(),
    inApp: () => inApp && signedIn(), exitApp: () => { inApp = false; }, shelfCard,
    render: renderLanding
  };
  // app.js draws its first screen before this file loads; redraw once so first-time visitors see the landing page.
  if (window.CCNA_LANDING.active() && typeof render === 'function') render();
})();
