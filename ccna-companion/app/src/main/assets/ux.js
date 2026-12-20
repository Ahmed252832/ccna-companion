// Ease of use: one search box for everything, "pick up where you left off", install-as-app, and a text-size setting.
// Loaded last; uses state, save, render, esc, tr, title, PATH, ALL_QUESTIONS, topicVideos, isExtra, tab and quiz from app.js.
(function () {
  'use strict';
  const T = {
    en: {
      search: 'Search', placeholder: 'Search lessons, labs, commands, questions…', hint: '↑ ↓ to move · Enter to open · Esc to close',
      groups: {go: 'Go to', lesson: 'Lessons', lab: 'Labs', cmd: 'IOS commands', q: 'Questions'}, none: 'No matches. Try a shorter word, a command like "ip route", or a topic like OSPF.',
      empty: 'Type to search across the whole app.', done: 'done', video: 'videos', card: 'v2.0 card', practise: 'practise this question',
      resume: 'Pick up where you left off', resumeMock: (a, n) => `Resume your mock exam · ${a}/${n} answered`, resumeLab: (x, m, n) => `Continue lab: ${x} · ${m}/${n} objectives`,
      text: 'Text size', textNote: 'Makes everything in the app larger or smaller.', sizes: ['Small', 'Default', 'Large', 'Larger'],
      install: 'Install the app', installNote: 'Add CCNA Companion to your home screen or desktop. It opens in its own window and works offline.', installBtn: 'Install',
      iosNote: 'On iPhone or iPad: tap Share, then "Add to Home Screen".', installed: 'Installed. You are using the app version.',
      android: 'Android app', androidNote: 'Prefer a real Android app? Download the latest APK (Android 7+). Your account and progress sync between the website and the app.', androidBtn: 'Download APK',
      banner: 'Install CCNA Companion for one-tap access and offline study.', later: 'Not now',
      keys: 'Keyboard shortcuts', keyList: [['/', 'Search'], ['1–4', 'Pick an answer or a grade'], ['Enter', 'Check, reveal or go to the next question'], ['← →', 'Move between mock questions'], ['Esc', 'Close a dialog or search']],
      sc: {
        mock: ['Mock exam', 'mock exam test full practice'], subnet: ['Subnetting trainer', 'subnet subnetting mask cidr calculator'], cli: ['IOS command practice', 'cli ios commands practice terminal'],
        ref: ['IOS command reference', 'reference commands cheat sheet cli'], labs: ['Network labs', 'labs lab simulator packet tracer'], mistakes: ['Mistake notebook', 'mistakes wrong notebook errors'],
        saved: ['Saved questions', 'saved bookmarks starred favourite notes'], ready: ['Exam readiness', 'readiness score domains weak progress'], ach: ['Achievements and badges', 'xp level badges achievements goal'],
        map: ['Roadmap', 'roadmap path lessons all topics'], library: ['Resources', 'resources videos library notes'], settings: ['Settings', 'settings preferences account reminders'],
        theme: ['Switch light / dark mode', 'dark light theme night mode'], lang: ['বাংলায় দেখো', 'bangla bengali language bn'], size: ['Text size', 'text size font bigger larger zoom']
      }
    },
    bn: {
      search: 'খোঁজো', placeholder: 'অধ্যায়, ল্যাব, কমান্ড, প্রশ্ন খোঁজো…', hint: '↑ ↓ সরাও · Enter খোলো · Esc বন্ধ',
      groups: {go: 'যাও', lesson: 'অধ্যায়', lab: 'ল্যাব', cmd: 'IOS কমান্ড', q: 'প্রশ্ন'}, none: 'কিছু পাওয়া যায়নি। ছোট শব্দ, "ip route"-এর মতো কমান্ড, বা OSPF-এর মতো টপিক দিয়ে চেষ্টা করো।',
      empty: 'পুরো অ্যাপে খুঁজতে লেখো।', done: 'শেষ', video: 'ভিডিও', card: 'v2.0 কার্ড', practise: 'এই প্রশ্ন অনুশীলন করো',
      resume: 'যেখানে থেমেছিলে সেখান থেকে', resumeMock: (a, n) => `মক পরীক্ষা চালিয়ে যাও · ${a}/${n} উত্তর দেওয়া`, resumeLab: (x, m, n) => `ল্যাব চালিয়ে যাও: ${x} · ${m}/${n} লক্ষ্য`,
      text: 'লেখার আকার', textNote: 'অ্যাপের সবকিছু বড় বা ছোট করে।', sizes: ['ছোট', 'স্বাভাবিক', 'বড়', 'আরও বড়'],
      install: 'অ্যাপ ইনস্টল করো', installNote: 'CCNA Companion হোম স্ক্রিন বা ডেস্কটপে যোগ করো। এটি নিজের উইন্ডোতে খোলে আর অফলাইনেও চলে।', installBtn: 'ইনস্টল',
      iosNote: 'iPhone বা iPad-এ: Share চাপো, তারপর "Add to Home Screen"।', installed: 'ইনস্টল করা আছে। তুমি অ্যাপ সংস্করণ ব্যবহার করছ।',
      android: 'Android অ্যাপ', androidNote: 'আসল Android অ্যাপ চাও? সর্বশেষ APK নামাও (Android 7+)। তোমার অ্যাকাউন্ট আর অগ্রগতি ওয়েবসাইট ও অ্যাপের মধ্যে sync হয়।', androidBtn: 'APK নামাও',
      banner: 'এক ট্যাপে খোলা আর অফলাইনে পড়ার জন্য CCNA Companion ইনস্টল করো।', later: 'এখন না',
      keys: 'কীবোর্ড শর্টকাট', keyList: [['/', 'খোঁজো'], ['১–৪', 'উত্তর বা গ্রেড বাছাই'], ['Enter', 'যাচাই, উত্তর দেখা বা পরের প্রশ্ন'], ['← →', 'মক প্রশ্নের মধ্যে সরা'], ['Esc', 'ডায়ালগ বা খোঁজা বন্ধ']],
      sc: {
        mock: ['মক পরীক্ষা', 'mock exam test মক পরীক্ষা'], subnet: ['Subnetting অনুশীলন', 'subnet subnetting mask cidr সাবনেট'], cli: ['IOS কমান্ড অনুশীলন', 'cli ios commands কমান্ড'],
        ref: ['IOS কমান্ড রেফারেন্স', 'reference commands cheat কমান্ড তালিকা'], labs: ['নেটওয়ার্ক ল্যাব', 'labs lab simulator ল্যাব'], mistakes: ['ভুলের খাতা', 'mistakes wrong ভুল খাতা'],
        saved: ['সেভ করা প্রশ্ন', 'saved bookmarks starred সেভ তারা নোট'], ready: ['পরীক্ষার প্রস্তুতি', 'readiness score প্রস্তুতি দুর্বল'], ach: ['অর্জন ও ব্যাজ', 'xp level badges ব্যাজ অর্জন লেভেল'],
        map: ['রোডম্যাপ', 'roadmap path রোডম্যাপ অধ্যায়'], library: ['রিসোর্স', 'resources videos রিসোর্স ভিডিও'], settings: ['সেটিংস', 'settings সেটিংস অ্যাকাউন্ট'],
        theme: ['লাইট / ডার্ক মোড বদলাও', 'dark light theme ডার্ক থিম'], lang: ['Switch to English', 'english language ইংরেজি'], size: ['লেখার আকার', 'text size font বড় লেখা']
      }
    }
  };
  const lang = () => (typeof state !== 'undefined' && state.lang === 'en' ? 'en' : 'bn');
  const t = k => T[lang()][k] ?? T.en[k];
  const h = v => (typeof esc === 'function' ? esc(v) : String(v));
  const num = n => (lang() === 'bn' ? String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(n));
  const SIZES = [0.9, 1, 1.12, 1.25];
  const isWeb = () => typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
  const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const APK = 'https://github.com/Ahmed252832/ccna-companion/releases/latest/download/CCNA-Companion.apk';
  let deferredPrompt = null;

  // ---------- text size ----------
  const textSize = () => { let v = Number(state && state.textSize); if (!SIZES.includes(v)) { try { v = Number(localStorage.getItem('ccna-ui-text')); } catch (e) {} } return SIZES.includes(v) ? v : 1; };
  function applySize() { if (!document.body) return; const v = textSize(); document.body.style.zoom = v === 1 ? '' : String(v); document.documentElement.dataset.text = String(v); }

  // ---------- search ----------
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const SHORTCUTS = [
    ['mock', '📝', 'data-action="start-mock"'], ['labs', '🧪', 'data-ux="tool" data-value="labs"'], ['subnet', '🧮', 'data-ux="tool" data-value="subnet"'], ['cli', '⌨️', 'data-ux="tool" data-value="cli"'],
    ['ref', '📖', 'data-ux="tool" data-value="cli-ref"'], ['mistakes', '📕', 'data-ux="review" data-value="mistakes"'], ['saved', '★', 'data-ux="review" data-value="saved"'], ['ready', '🎯', 'data-ux="ready"'],
    ['ach', '🏅', 'data-ux="ach"'], ['map', '🗺️', 'data-action="tab" data-tab="map"'], ['library', '📚', 'data-action="tab" data-tab="library"'], ['settings', '⚙️', 'data-action="tab" data-tab="settings"'],
    ['size', 'Aa', 'data-ux="goto-size"'], ['theme', '◐', 'data-ux="theme"'], ['lang', 'অ/A', 'data-action="language"']
  ];
  function index() {
    const out = [];
    for (const [key, icon, attrs] of SHORTCUTS) { const [label, kw] = t('sc')[key]; const other = T[lang() === 'en' ? 'bn' : 'en'].sc[key]; out.push({g: 'go', icon, label, meta: '', hay: norm(`${label} ${kw} ${other[0]} ${other[1]}`), attrs}); }
    for (const item of PATH) {
      const vids = typeof topicVideos === 'function' ? topicVideos(item.id).length : 0, extra = typeof isExtra === 'function' && isExtra(item);
      const attrs = extra ? `data-action="open-card" data-id="${h(item.id)}"` : vids ? `data-action="open-videos" data-id="${h(item.id)}"` : `data-action="tab" data-tab="map"`;
      const done = (state.done || []).includes(item.id);
      out.push({g: 'lesson', icon: done ? '✓' : '📘', label: title(item), meta: `${extra ? t('card') + (item.objective ? ' ' + item.objective : '') : vids ? `${num(vids)} ${t('video')}` : ''}${done ? ' · ' + t('done') : ''}`, hay: norm(`${title(item)} ${item.title || ''} ${item.en || ''} ${item.bn || ''} ${item.slug || ''} ${item.objective || ''} ${item.domain || ''}`), attrs});
    }
    for (const l of (window.CCNA_LABS?.all ? CCNA_LABS.all() : [])) out.push({g: 'lab', icon: l.done ? '✓' : l.kind === 'fix' ? '🔧' : '🧪', label: l.title[lang() === 'en' ? 0 : 1], meta: l.done ? t('done') : '', hay: norm(`${l.title[0]} ${l.title[1]} ${l.topic} ${l.id} lab`), attrs: `data-ux="lab" data-value="${h(l.id)}"`});
    const cli = window.CCNA_TOOLS?._test?.CLI || [];
    for (const c of cli) { const cmd = String(c.answers[0]).replace(/[{}]/g, ''); out.push({g: 'cmd', icon: '›_', label: cmd, meta: lang() === 'en' ? c.en : c.bn, hay: norm(`${c.answers.join(' ')} ${c.en} ${c.bn} ${c.topic}`), attrs: `data-ux="tool" data-value="cli-ref" data-q="${h(cmd)}"`, mono: true}); }
    return out;
  }
  let idx = null, idxLang = '', active = 0;
  function results(query) {
    const q = norm(query).trim();
    if (!q) return [];
    if (!idx || idxLang !== lang()) { idx = index(); idxLang = lang(); }
    const words = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const it of idx) { if (!words.every(w => it.hay.includes(w))) continue; const lbl = norm(it.label); scored.push({...it, score: (lbl.startsWith(q) ? 3 : lbl.includes(q) ? 2 : 1) + (it.g === 'go' ? 0.5 : 0)}); }
    const groups = {};
    for (const r of scored.sort((a, b) => b.score - a.score)) (groups[r.g] ??= []).push(r);
    const limit = {go: 4, lesson: 6, lab: 4, cmd: 5};
    const flat = [];
    for (const g of ['go', 'lesson', 'lab', 'cmd']) for (const r of (groups[g] || []).slice(0, limit[g])) flat.push(r);
    if (q.length >= 3) {
      let n = 0;
      for (const item of ALL_QUESTIONS) {
        if (n >= 5) break;
        const text = item.type === 'flash' ? `${item.q} ${item.a} ${item.bnQ || ''} ${item.bnA || ''}` : `${item.en[0]} ${item.en[1].join(' ')} ${item.bn ? item.bn[0] : ''}`;
        if (!words.every(w => norm(text).includes(w))) continue;
        const label = item.type === 'flash' ? (lang() === 'bn' && item.bnQ ? item.bnQ : item.q) : (item[lang()] || item.en)[0];
        flat.push({g: 'q', icon: '?', label, meta: t('practise'), attrs: `data-action="start-quiz" data-mode="ids" data-topic="${h(item.id)}"`});
        n++;
      }
    }
    return flat;
  }
  function drawResults() {
    const box = document.getElementById('srch-results'), input = document.getElementById('srch-input');
    if (!box || !input) return;
    const list = results(input.value);
    active = Math.min(active, Math.max(0, list.length - 1));
    if (!input.value.trim()) { box.innerHTML = `<p class="srch-empty">${t('empty')}</p>`; return; }
    if (!list.length) { box.innerHTML = `<p class="srch-empty">${t('none')}</p>`; return; }
    let html = '', last = '', i = 0;
    for (const r of list) {
      if (r.g !== last) { html += `${last ? '</div>' : ''}<div class="srch-group" role="group" aria-label="${h(t('groups')[r.g])}"><h4>${h(t('groups')[r.g])}</h4>`; last = r.g; }
      html += `<button type="button" class="srch-item ${i === active ? 'on' : ''}" role="option" aria-selected="${i === active}" ${r.attrs}><span class="srch-icon" aria-hidden="true">${h(r.icon)}</span><span class="srch-text"><span class="${r.mono ? 'mono' : ''}">${h(r.label)}</span>${r.meta ? `<small>${h(r.meta)}</small>` : ''}</span></button>`;
      i++;
    }
    box.innerHTML = html + '</div>';
  }
  function openSearch(prefill = '') {
    if (document.getElementById('srch')) { document.getElementById('srch-input')?.focus(); return; }
    idx = null; active = 0;
    const el = document.createElement('div');
    el.id = 'srch'; el.className = 'srch-backdrop';
    el.innerHTML = `<div class="srch-panel" role="dialog" aria-modal="true" aria-label="${h(t('search'))}"><div class="srch-bar"><span aria-hidden="true">⌕</span><input id="srch-input" type="search" placeholder="${h(t('placeholder'))}" autocomplete="off" spellcheck="false" aria-controls="srch-results" value="${h(prefill)}"><button type="button" class="srch-close" data-ux="search-close" aria-label="Close">Esc</button></div><div id="srch-results" class="srch-results" role="listbox"></div><p class="srch-hint">${h(t('hint'))}</p></div>`;
    document.body.appendChild(el);
    drawResults();
    setTimeout(() => document.getElementById('srch-input')?.focus(), 0);
  }
  const closeSearch = () => document.getElementById('srch')?.remove();

  // ---------- resume, install, settings ----------
  function resumeCard() {
    const rows = [];
    const ms = state.mockSession;
    if (ms && !ms.finishedAt && ms.ids) rows.push(`<button class="resume-row" data-action="tab" data-tab="practice"><span aria-hidden="true">📝</span><span>${h(t('resumeMock')(num(Object.keys(ms.answers || {}).length), num(ms.ids.length)))}</span><span aria-hidden="true">›</span></button>`);
    const labs = window.CCNA_LABS?.all ? CCNA_LABS.all().filter(l => l.started && !l.done && Date.now() - l.at < 14 * 86400000).sort((a, b) => b.at - a.at) : [];
    if (labs[0]) { const p = CCNA_LABS.progress(labs[0].id) || {met: 0, total: labs[0].objectives}; rows.push(`<button class="resume-row" data-ux="lab" data-value="${h(labs[0].id)}"><span aria-hidden="true">🧪</span><span>${h(t('resumeLab')(labs[0].title[lang() === 'en' ? 0 : 1], num(p.met), num(p.total)))}</span><span aria-hidden="true">›</span></button>`); }
    const ui = state.ui || {};
    const banner = isWeb() && !standalone() && deferredPrompt && !ui.installDismissed ? `<div class="install-banner"><span>📲 ${h(t('banner'))}</span><div class="row"><button class="primary small-btn" data-ux="install">${h(t('installBtn'))}</button><button class="plain small-btn" data-ux="install-later">${h(t('later'))}</button></div></div>` : '';
    return (rows.length ? `<section class="card resume-card"><div class="eyebrow">${h(t('resume'))}</div>${rows.join('')}</section>` : '') + banner;
  }
  function settingsCards() {
    const v = textSize();
    let html = `<section class="card" id="text-size-card"><h2>${h(t('text'))}</h2><p class="subtle" style="margin-top:0">${h(t('textNote'))}</p><div class="row wrap size-row">${SIZES.map((s, i) => `<button class="${s === v ? 'primary' : 'plain'}" data-ux="text" data-value="${s}" aria-pressed="${s === v}" style="font-size:${Math.round(14 * s)}px">${h(t('sizes')[i])}</button>`).join('')}</div></section>`;
    if (isWeb()) {
      const inst = standalone() ? `<p class="muted">✓ ${h(t('installed'))}</p>` : deferredPrompt ? `<button class="primary" data-ux="install">📲 ${h(t('installBtn'))}</button>` : isIOS() ? `<p class="note">${h(t('iosNote'))}</p>` : '';
      if (inst) html += `<section class="card"><h2>${h(t('install'))}</h2><p class="subtle" style="margin-top:0">${h(t('installNote'))}</p>${inst}</section>`;
      if (!/iphone|ipad|ipod/i.test(navigator.userAgent || '')) html += `<section class="card"><h2>${h(t('android'))}</h2><p class="subtle" style="margin-top:0">${h(t('androidNote'))}</p><button class="secondary" data-action="open" data-url="${APK}">⬇ ${h(t('androidBtn'))}</button></section>`;
    }
    html += `<details class="card keys-card"><summary><h2 style="display:inline">${h(t('keys'))}</h2></summary><dl class="key-list">${t('keyList').map(([k, d]) => `<dt><kbd>${h(k)}</kbd></dt><dd>${h(d)}</dd>`).join('')}</dl></details>`;
    return html;
  }

  function settingsSections(group) {
    const out = [], v = textSize();
    if (group === 'display') out.push({id: 'text-size-card', title: t('text'), desc: t('textNote'), body: `<div class="row wrap size-row">${SIZES.map((s, i) => `<button class="${s === v ? 'primary' : 'plain'}" data-ux="text" data-value="${s}" aria-pressed="${s === v}" style="font-size:${Math.round(14 * s)}px">${h(t('sizes')[i])}</button>`).join('')}</div>`});
    if (group === 'app') {
      if (isWeb()) {
        const inst = standalone() ? `<p class="muted">✓ ${h(t('installed'))}</p>` : deferredPrompt ? `<button class="primary" data-ux="install">📲 ${h(t('installBtn'))}</button>` : isIOS() ? `<p class="note">${h(t('iosNote'))}</p>` : '';
        if (inst) out.push({title: t('install'), desc: t('installNote'), body: inst});
        if (!/iphone|ipad|ipod/i.test(navigator.userAgent || '')) out.push({title: t('android'), desc: t('androidNote'), body: `<button class="secondary" data-action="open" data-url="${APK}">⬇ ${h(t('androidBtn'))}</button>`});
      }
      out.push({title: t('keys'), desc: '', body: `<dl class="key-list">${t('keyList').map(([k, d]) => `<dt><kbd>${h(k)}</kbd></dt><dd>${h(d)}</dd>`).join('')}</dl>`});
    }
    return out;
  }

  // ---------- events ----------
  const go = fn => { closeSearch(); fn(); render(); window.scrollTo?.(0, 0); };
  const resetViews = () => { window.CCNA_TOOLS?.reset?.(); window.CCNA_LABS?.reset?.(); window.CCNA_REVIEW?.reset?.(); window.CCNA_READY?.reset?.(); window.CCNA_GAMIFY?.reset?.(); try { quiz = null; } catch (e) {} };
  document.addEventListener('click', event => {
    const el = event.target.closest?.('[data-ux]');
    if (!el) {
      // Any app action chosen from the search panel closes it.
      if (event.target.closest?.('#srch .srch-item')) setTimeout(closeSearch, 0);
      else if (event.target.id === 'srch') closeSearch();
      return;
    }
    const a = el.dataset.ux, v = el.dataset.value;
    if (a === 'search') return openSearch();
    if (a === 'search-close') return closeSearch();
    if (a === 'lab') return go(() => { resetViews(); if (state.mockSession && !state.mockSession.finishedAt) { tab = 'practice'; return; } CCNA_LABS.openLab(v); tab = 'practice'; });
    if (a === 'tool') return go(() => { resetViews(); tab = 'practice'; if (state.mockSession && !state.mockSession.finishedAt) return; if (v === 'labs') CCNA_LABS.open(); else CCNA_TOOLS?.open?.(v, el.dataset.q || ''); });
    if (a === 'review') return go(() => { resetViews(); tab = 'practice'; CCNA_REVIEW?.open?.(v); });
    if (a === 'ready') return go(() => { resetViews(); tab = 'today'; CCNA_READY?.open?.(); });
    if (a === 'ach') return go(() => { resetViews(); tab = 'today'; CCNA_GAMIFY?.open?.(); });
    if (a === 'goto-size') { closeSearch(); resetViews(); tab = 'settings'; render(); setTimeout(() => document.getElementById('text-size-card')?.scrollIntoView?.({block: 'center'}), 30); return; }
    if (a === 'theme') { closeSearch(); state.theme = state.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('ccna-ui-theme', state.theme); } catch (e) {} save(); render(); return; }
    if (a === 'text') { const s = Number(v); if (!SIZES.includes(s)) return; state.textSize = s; try { localStorage.setItem('ccna-ui-text', String(s)); } catch (e) {} save(); applySize(); render(); return; }
    if (a === 'install') { if (!deferredPrompt) return; const p = deferredPrompt; deferredPrompt = null; p.prompt(); p.userChoice?.finally?.(() => render()); render(); return; }
    if (a === 'install-later') { state.ui = {...(state.ui || {}), installDismissed: true}; save(); render(); }
  });
  document.addEventListener('input', event => { if (event.target?.id === 'srch-input') { active = 0; drawResults(); } });
  document.addEventListener('keydown', event => {
    const open = document.getElementById('srch');
    if (open) {
      const items = [...open.querySelectorAll('.srch-item')];
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeSearch(); return; }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (!items.length) return; active = (active + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((b, i) => { b.classList.toggle('on', i === active); b.setAttribute('aria-selected', String(i === active)); }); items[active].scrollIntoView?.({block: 'nearest'}); return; }
      if (event.key === 'Enter' && event.target?.id === 'srch-input') { event.preventDefault(); items[active]?.click(); return; }
      if (event.key === 'Tab') { const f = [...open.querySelectorAll('input,button')]; const i = f.indexOf(document.activeElement); if (event.shiftKey && i <= 0) { event.preventDefault(); f[f.length - 1].focus(); } else if (!event.shiftKey && i === f.length - 1) { event.preventDefault(); f[0].focus(); } }
      return;
    }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '') || event.target?.isContentEditable;
    if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') || (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey)) {
      if (!document.querySelector('.tabs') || document.querySelector('.modal-backdrop')) return;
      event.preventDefault(); openSearch();
    }
  }, true);
  window.addEventListener?.('beforeinstallprompt', event => { event.preventDefault(); deferredPrompt = event; if (typeof render === 'function' && typeof tab !== 'undefined' && (tab === 'today' || tab === 'settings')) render(); });
  window.addEventListener?.('appinstalled', () => { deferredPrompt = null; });

  // Re-apply the text size after every render (state can change on sign-in or account switch).
  const baseRender = render;
  render = function () { const r = baseRender.apply(this, arguments); applySize(); return r; };
  applySize();

  window.CCNA_UX = {resumeCard, settingsCards, settingsSections, openSearch, closeSearch, applySize, _test: {results, index, textSize}};
})();
