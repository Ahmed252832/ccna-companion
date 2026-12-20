// XP, levels, badges, daily goal, celebrations, a first-run tour and smooth view transitions.
// XP is derived from saved progress, so it stays correct across devices and never double-counts.
(function () {
  'use strict';
  const T = {
    en: {
      level: 'Level', xp: 'XP', toNext: 'to level', today: 'Today', goal: 'Daily goal', goalMet: 'Daily goal reached!', badges: 'Badges',
      achievements: 'Achievements', back: '← Back to today', breakdown: 'Where your XP comes from', last7: 'Last 7 days', locked: 'Locked',
      unlocked: 'Badge unlocked', levelUp: 'Level up!', goalLabel: 'XP per day', lessons: 'Lessons', quizzes: 'Quizzes', mocks: 'Mock exams', tools: 'Practice tools', labs: 'Labs',
      tourSkip: 'Skip tour', tourNext: 'Next', tourDone: 'Got it', tourOf: 'of', goalStreak: 'goal streak', days: 'days', view: 'View all'
    },
    bn: {
      level: 'লেভেল', xp: 'XP', toNext: 'বাকি, লেভেল', today: 'আজ', goal: 'দৈনিক লক্ষ্য', goalMet: 'আজকের লক্ষ্য পূরণ!', badges: 'ব্যাজ',
      achievements: 'অর্জন', back: '← আজকের পাতায় ফিরে যাও', breakdown: 'তোমার XP কোথা থেকে এসেছে', last7: 'গত ৭ দিন', locked: 'লক করা',
      unlocked: 'নতুন ব্যাজ', levelUp: 'লেভেল আপ!', goalLabel: 'প্রতিদিন XP', lessons: 'অধ্যায়', quizzes: 'কুইজ', mocks: 'মক পরীক্ষা', tools: 'প্র্যাকটিস টুল', labs: 'ল্যাব',
      tourSkip: 'ট্যুর বাদ দাও', tourNext: 'পরেরটি', tourDone: 'বুঝেছি', tourOf: '/', goalStreak: 'লক্ষ্যের ধারা', days: 'দিন', view: 'সব দেখো'
    }
  };
  const lang = () => (typeof state !== 'undefined' && state.lang === 'en' ? 'en' : 'bn');
  const t = k => T[lang()][k] ?? T.en[k];
  const L = (en, bn) => (lang() === 'en' ? en : bn);
  const h = v => (typeof esc === 'function' ? esc(v) : String(v));
  const today = () => (typeof localDate === 'function' ? localDate(new Date()) : new Date().toISOString().slice(0, 10));
  const nf = n => Number(n).toLocaleString(lang() === 'en' ? 'en-US' : 'en-IN');

  // ---------- XP and levels ----------
  const LEVEL_TITLES = [[1, 'Cable Rookie', 'কেবল রুকি'], [3, 'Packet Pusher', 'প্যাকেট পুশার'], [5, 'Subnet Slayer', 'সাবনেট স্লেয়ার'], [8, 'Routing Ranger', 'রাউটিং রেঞ্জার'], [11, 'Switching Sage', 'সুইচিং সাধক'], [15, 'Network Architect', 'নেটওয়ার্ক আর্কিটেক্ট']];
  const xpForLevel = lv => 50 * lv * (lv - 1); // L1 0, L2 100, L3 300, L4 600, L5 1000 ...
  const levelOf = xp => { let lv = 1; while (xpForLevel(lv + 1) <= xp) lv++; return lv; };
  const titleOf = lv => { const row = [...LEVEL_TITLES].reverse().find(r => lv >= r[0]); return L(row[1], row[2]); };

  function g() {
    state.gamify = state.gamify && typeof state.gamify === 'object' ? state.gamify : null;
    return state.gamify;
  }
  function parts() {
    const qs = Object.values(state.questionStats || {});
    const quizCorrect = qs.reduce((a, s) => a + (Number(s?.correct) || 0), 0), quizAttempts = qs.reduce((a, s) => a + (Number(s?.attempts) || 0), 0);
    const tools = state.tools || {}, sub = tools.subnet || {}, cli = tools.cli || {};
    const gm = state.gamify || {};
    const labsDone = Object.values(state.labs || {}).filter(x => x && x.done).length;
    return {
      lessons: (state.done || []).length * 50,
      quizzes: quizCorrect * 5 + (quizAttempts - quizCorrect),
      mocks: (Number(gm.mocks) || 0) * 100 + (Number(gm.mockRight) || 0) * 2,
      tools: (Number(sub.correct) || 0) * 5 + (Number(cli.correct) || 0) * 5,
      labs: labsDone * 120,
      _quizCorrect: quizCorrect, _labsDone: labsDone
    };
  }
  const totalXp = p => p.lessons + p.quizzes + p.mocks + p.tools + p.labs;

  // ---------- badges ----------
  const B = (id, icon, en, bn, den, dbn, test) => ({id, icon, en, bn, den, dbn, test});
  const BADGES = [
    B('first-lesson', '🌱', 'First step', 'প্রথম ধাপ', 'Complete your first lesson', 'প্রথম অধ্যায় শেষ করো', c => c.done >= 1),
    B('lessons-10', '📘', 'Getting serious', 'সিরিয়াস শুরু', 'Complete 10 lessons', '১০টি অধ্যায় শেষ করো', c => c.done >= 10),
    B('lessons-40', '📚', 'Halfway there', 'অর্ধেক পথ', 'Complete 40 lessons', '৪০টি অধ্যায় শেষ করো', c => c.done >= 40),
    B('all-lessons', '🎓', 'Roadmap complete', 'রোডম্যাপ সম্পূর্ণ', 'Complete every topic', 'সব টপিক শেষ করো', c => c.done >= c.total),
    B('quiz-50', '✅', 'Quiz regular', 'কুইজ নিয়মিত', 'Answer 50 quiz questions correctly', '৫০টি কুইজ প্রশ্নের সঠিক উত্তর দাও', c => c.quizCorrect >= 50),
    B('quiz-250', '🧠', 'Quiz master', 'কুইজ মাস্টার', 'Answer 250 quiz questions correctly', '২৫০টি কুইজ প্রশ্নের সঠিক উত্তর দাও', c => c.quizCorrect >= 250),
    B('mock-first', '📝', 'Exam rehearsal', 'পরীক্ষার মহড়া', 'Finish a full practice mock', 'একটি পূর্ণ মক পরীক্ষা শেষ করো', c => c.mocks >= 1),
    B('mock-80', '🏅', 'Exam ready', 'পরীক্ষার জন্য প্রস্তুত', 'Score 80% or more in a mock', 'মকে ৮০% বা বেশি পাও', c => c.bestMock >= 80),
    B('subnet-25', '🧮', 'Subnet solver', 'সাবনেট সমাধানকারী', 'Get 25 subnetting questions right', '২৫টি সাবনেটিং প্রশ্ন সঠিক করো', c => c.subnet >= 25),
    B('subnet-perfect', '🎯', 'Perfect sprint', 'নিখুঁত স্প্রিন্ট', 'Score 10/10 in a subnetting sprint', 'সাবনেটিং স্প্রিন্টে ১০/১০ পাও', c => c.sprint >= 10),
    B('subnet-speed', '⚡', 'Lightning subnetter', 'বিদ্যুৎ গতি', '10/10 sprint in under 2 minutes', '২ মিনিটের কমে ১০/১০ স্প্রিন্ট', c => c.sprint >= 10 && c.sprintSeconds > 0 && c.sprintSeconds < 120),
    B('cli-50', '⌨️', 'Command line pro', 'কমান্ড লাইন প্রো', 'Type 50 IOS commands correctly', '৫০টি IOS কমান্ড সঠিক লেখো', c => c.cli >= 50),
    B('cli-all', '🛠️', 'All-round engineer', 'সব দিকের ইঞ্জিনিয়ার', '80%+ in every IOS topic (5+ tries each)', 'প্রতিটি IOS বিষয়ে ৮০%+ (প্রতিটিতে ৫+ চেষ্টা)', c => c.cliAll),
    B('lab-first', '🔌', 'Plugged in', 'সংযুক্ত', 'Complete your first network lab', 'প্রথম নেটওয়ার্ক ল্যাব শেষ করো', c => c.labs >= 1),
    B('lab-all', '🌐', 'Lab engineer', 'ল্যাব ইঞ্জিনিয়ার', 'Complete every network lab', 'সব নেটওয়ার্ক ল্যাব শেষ করো', c => c.labs >= c.labsTotal && c.labsTotal > 0),
    B('streak-3', '🔥', 'On a roll', 'ধারা চলছে', 'Study 3 days in a row', 'টানা ৩ দিন পড়ো', c => c.streak >= 3),
    B('streak-7', '📅', 'Week warrior', 'সপ্তাহের যোদ্ধা', 'Study 7 days in a row', 'টানা ৭ দিন পড়ো', c => c.streak >= 7),
    B('streak-30', '🏆', 'Unstoppable', 'অপ্রতিরোধ্য', 'Study 30 days in a row', 'টানা ৩০ দিন পড়ো', c => c.streak >= 30),
    B('goal-7', '💪', 'Goal getter', 'লক্ষ্য পূরণকারী', 'Reach your daily goal on 7 days', '৭ দিন দৈনিক লক্ষ্য পূরণ করো', c => c.goalDays >= 7),
    B('level-5', '⭐', 'Level 5', 'লেভেল ৫', 'Reach level 5', 'লেভেল ৫-এ পৌঁছাও', c => c.level >= 5),
    B('level-10', '🌟', 'Level 10', 'লেভেল ১০', 'Reach level 10', 'লেভেল ১০-এ পৌঁছাও', c => c.level >= 10)
  ];
  function context(p, xp) {
    const tools = state.tools || {}, cliTopics = Object.values((tools.cli || {}).topics || {}), gm = state.gamify || {};
    const goal = Number(gm.goal) || 60;
    return {
      done: (state.done || []).length, total: typeof PATH !== 'undefined' ? PATH.length : 80, quizCorrect: p._quizCorrect,
      mocks: Number(gm.mocks) || 0, bestMock: Number(gm.bestMock) || 0,
      subnet: Number((tools.subnet || {}).correct) || 0, sprint: Number((tools.subnet || {}).sprintBest?.score) || 0, sprintSeconds: Number((tools.subnet || {}).sprintBest?.seconds) || 0,
      cli: Number((tools.cli || {}).correct) || 0,
      cliAll: cliTopics.length >= 7 && cliTopics.every(x => x.answered >= 5 && x.correct / x.answered >= 0.8),
      labs: p._labsDone, labsTotal: window.CCNA_LABS ? CCNA_LABS.count() : 0,
      streak: typeof studyStreak === 'function' ? studyStreak() : 0,
      goalDays: Object.values(gm.days || {}).filter(v => v >= goal).length,
      level: levelOf(xp)
    };
  }

  // ---------- daily tracking ----------
  function track(xp) {
    const gm = g();
    const d = today();
    if (!gm.dayStart || gm.dayStart.date !== d) gm.dayStart = {date: d, xp};
    gm.days = gm.days || {};
    gm.days[d] = Math.max(0, xp - gm.dayStart.xp);
    const keys = Object.keys(gm.days).sort();
    while (keys.length > 60) delete gm.days[keys.shift()];
    return gm.days[d];
  }

  // ---------- celebrations ----------
  function confetti() {
    if (typeof document.createElement !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    document.body.appendChild(canvas);
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.scale(dpr, dpr);
    const colors = ['#0c64b5', '#22a986', '#ffb020', '#ff5d73', '#7c5cff', '#4fa3f7'];
    const parts = Array.from({length: 140}, () => ({x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 11 - 4, r: Math.random() * 6 + 4, a: Math.random() * Math.PI, va: (Math.random() - 0.5) * 0.3, c: colors[Math.floor(Math.random() * colors.length)]}));
    const start = performance.now();
    const frame = now => {
      const el = now - start;
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) { p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - el / 1800); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); }
      if (el < 1800) requestAnimationFrame(frame); else canvas.remove();
    };
    requestAnimationFrame(frame);
  }
  function announce(icon, title, text) {
    if (typeof document.createElement !== 'function') return;
    let host = document.getElementById('celebrations');
    if (!host) { host = document.createElement('div'); host.id = 'celebrations'; host.className = 'celebrations'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    const card = document.createElement('div');
    card.className = 'celebrate-card';
    card.innerHTML = `<span class="celebrate-icon" aria-hidden="true">${icon}</span><div><strong>${h(title)}</strong><span>${h(text)}</span></div>`;
    host.appendChild(card);
    setTimeout(() => card.classList.add('leaving'), 3600);
    setTimeout(() => card.remove(), 4000);
  }
  function celebrate(text) { confetti(); if (text) announce('🎉', text, ''); }

  let lastCheck = '';
  function check() {
    if (typeof state === 'undefined' || !state.ready || typeof document.querySelector !== 'function' || !document.querySelector('.tabs')) return;
    const p = parts(), xp = totalXp(p);
    let gm = g(), fresh = false;
    if (!gm) {
      // First run on this account: start tracking quietly, without celebrating what was earned before.
      const best = (state.mockHistory || []).reduce((a, m) => Math.max(a, m.total ? Math.round(m.right / m.total * 100) : 0), 0);
      gm = state.gamify = {goal: 60, mocks: (state.mockHistory || []).length, mockRight: (state.mockHistory || []).reduce((a, m) => a + (Number(m.right) || 0), 0), bestMock: best, seen: [], level: 1, tourDone: Boolean(state.done && state.done.length > 0)};
      fresh = true;
    }
    const xpNow = totalXp(parts());
    const todayXp = track(xpNow);
    const ctx = context(parts(), xpNow);
    const earned = BADGES.filter(b => { try { return b.test(ctx); } catch (e) { return false; } }).map(b => b.id);
    const lv = levelOf(xpNow);
    const goalHit = todayXp >= (Number(gm.goal) || 60);
    const key = JSON.stringify([xpNow, earned, lv, goalHit, gm.goal]);
    if (key === lastCheck && !fresh) return;
    lastCheck = key;
    if (fresh) { gm.seen = earned; gm.level = lv; gm.goalShown = goalHit ? today() : ''; save(); return; }
    const newBadges = earned.filter(id => !gm.seen.includes(id));
    let changed = false;
    if (newBadges.length) {
      gm.seen = [...gm.seen, ...newBadges]; changed = true;
      newBadges.forEach((id, i) => { const b = BADGES.find(x => x.id === id); setTimeout(() => announce(b.icon, t('unlocked'), L(b.en, b.bn)), i * 700); });
    }
    if (lv > (gm.level || 1)) { gm.level = lv; changed = true; announce('⬆️', `${t('levelUp')} ${t('level')} ${lv}`, titleOf(lv)); }
    if (goalHit && gm.goalShown !== today()) { gm.goalShown = today(); changed = true; announce('🎯', t('goalMet'), `${todayXp} ${t('xp')}`); }
    if (changed) { confetti(); save(); }
  }

  // ---------- views ----------
  let view = null;
  function todayCard() {
    if (typeof state === 'undefined' || !state.ready) return '';
    const p = parts(), xp = totalXp(p), lv = levelOf(xp), base = xpForLevel(lv), next = xpForLevel(lv + 1);
    const gm = state.gamify || {}, goal = Number(gm.goal) || 60, todayXp = gm.days?.[today()] || 0;
    const pctGoal = Math.min(100, Math.round(todayXp / goal * 100)), pctLevel = Math.round((xp - base) / (next - base) * 100);
    const earned = (gm.seen || []).length;
    return `<section class="card xp-card"><button class="xp-open" data-gam="open" aria-label="${t('achievements')}"></button>
      <div class="goal-ring ${pctGoal >= 100 ? 'met' : ''}" style="--p:${pctGoal}" role="img" aria-label="${t('goal')} ${todayXp}/${goal}"><span><strong>${todayXp}</strong><small>/${goal} ${t('xp')}</small></span></div>
      <div class="xp-info"><div class="eyebrow">${t('level')} ${lv} · ${h(titleOf(lv))}</div><div class="xp-bar" aria-hidden="true"><i style="width:${pctLevel}%"></i></div><span class="xp-meta">${nf(xp)} ${t('xp')} · ${nf(next - xp)} ${t('toNext')} ${lv + 1}</span></div>
      <div class="xp-badges" aria-hidden="true"><span>🏅</span><strong>${earned}/${BADGES.length}</strong><small>${t('badges')}</small></div></section>`;
  }
  function renderAchievements() {
    const p = parts(), xp = totalXp(p), lv = levelOf(xp), base = xpForLevel(lv), next = xpForLevel(lv + 1), gm = state.gamify || {}, goal = Number(gm.goal) || 60;
    const ctx = context(p, xp), seen = new Set(gm.seen || []);
    const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const key = typeof localDate === 'function' ? localDate(d) : d.toISOString().slice(0, 10); return {key, label: d.toLocaleDateString(lang() === 'en' ? 'en-US' : 'bn-BD', {weekday: 'short'}), xp: gm.days?.[key] || 0}; });
    const maxDay = Math.max(goal, ...days.map(d => d.xp));
    const rows = [[t('lessons'), p.lessons], [t('quizzes'), p.quizzes], [t('mocks'), p.mocks], [t('tools'), p.tools], [t('labs'), p.labs]];
    return `<section class="card"><button class="back-link" data-gam="close">${t('back')}</button>
      <div class="level-hero"><div class="level-badge"><span>${lv}</span></div><div><div class="eyebrow">${t('level')} ${lv}</div><h2>${h(titleOf(lv))}</h2><div class="xp-bar big"><i style="width:${Math.round((xp - base) / (next - base) * 100)}%"></i></div><span class="xp-meta">${nf(xp)} ${t('xp')} · ${nf(next - xp)} ${t('toNext')} ${lv + 1}</span></div></div></section>
      <section class="card"><div class="row between wrap"><h2>${t('goal')}</h2><div class="segmented goal-pick" role="radiogroup">${[30, 60, 100, 150].map(v => `<button type="button" role="radio" aria-checked="${goal === v}" class="${goal === v ? 'on' : ''}" data-gam="goal" data-value="${v}">${v}</button>`).join('')}</div></div><p class="subtle">${t('goalLabel')}</p>
        <div class="week-bars">${days.map(d => `<div class="wb"><div class="wb-col"><i class="${d.xp >= goal ? 'met' : ''}" style="height:${Math.round(d.xp / maxDay * 100)}%"></i><b class="wb-goal" style="bottom:${Math.round(goal / maxDay * 100)}%"></b></div><span>${h(d.label)}</span><small>${d.xp}</small></div>`).join('')}</div></section>
      <section class="card"><h2>${t('breakdown')}</h2><div class="xp-rows">${rows.map(([label, v]) => `<div class="xp-row"><span>${label}</span><div class="xp-bar"><i style="width:${xp ? Math.round(v / xp * 100) : 0}%"></i></div><strong>${nf(v)}</strong></div>`).join('')}</div></section>
      <section class="card"><h2>${t('badges')} · ${seen.size}/${BADGES.length}</h2><div class="badge-grid">${BADGES.map(b => { const has = seen.has(b.id) || (() => { try { return b.test(ctx); } catch (e) { return false; } })(); return `<div class="badge ${has ? 'earned' : 'locked'}"><span class="badge-icon" aria-hidden="true">${b.icon}</span><strong>${h(L(b.en, b.bn))}</strong><small>${h(L(b.den, b.dbn))}</small>${has ? '' : `<em>${t('locked')}</em>`}</div>`; }).join('')}</div></section>`;
  }

  // ---------- first-run tour ----------
  const TOUR = [
    {sel: '.study-hub', en: 'This is your next lesson. Start the timer, open the videos and notes, then tap Mark lesson complete.', bn: 'এটি তোমার পরের অধ্যায়। টাইমার চালু করো, ভিডিও আর নোট খোলো, তারপর "শেষ হিসেবে চিহ্ন দাও" চাপো।'},
    {sel: '.xp-card', en: 'Lessons, quizzes, tools and labs earn XP. Fill the ring every day to reach your daily goal and unlock badges.', bn: 'অধ্যায়, কুইজ, টুল আর ল্যাব থেকে XP পাবে। প্রতিদিন রিংটি পূর্ণ করে দৈনিক লক্ষ্য পূরণ করো আর ব্যাজ জেতো।'},
    {sel: '[data-tab=practice]', en: 'Practice has quizzes, the timed mock exam, the subnetting trainer, IOS command practice and network labs.', bn: 'প্র্যাকটিসে আছে কুইজ, সময়ভিত্তিক মক পরীক্ষা, সাবনেটিং ট্রেনার, IOS কমান্ড প্র্যাকটিস আর নেটওয়ার্ক ল্যাব।'},
    {sel: '[data-tab=map]', en: 'The roadmap shows all 80 topics in order. Tick topics off or jump to any of them.', bn: 'রোডম্যাপে ৮০টি টপিক ক্রমানুসারে আছে। টপিক শেষ চিহ্ন দাও বা যেকোনোটিতে যাও।'},
    {sel: '[data-tab=settings]', en: 'Change language, theme, reminders and your account here. Good luck with the CCNA!', bn: 'ভাষা, থিম, রিমাইন্ডার আর অ্যাকাউন্ট এখানে বদলাও। CCNA-র জন্য শুভকামনা!'}
  ];
  let tourStep = -1;
  function placeTour() {
    const box = document.getElementById('tour'); if (!box || tourStep < 0) return;
    const step = TOUR[tourStep], target = document.querySelector(step.sel);
    const spot = box.querySelector('.tour-spot'), tip = box.querySelector('.tour-tip');
    if (!target) { spot.style.cssText = 'display:none'; tip.style.cssText = 'left:50%;top:50%;transform:translate(-50%,-50%)'; return; }
    // With the text-size setting the body is zoomed; convert viewport pixels to zoomed CSS pixels.
    const z = parseFloat(document.body.style.zoom) || 1, raw = target.getBoundingClientRect(), pad = 8;
    const r = {left: raw.left / z, top: raw.top / z, width: raw.width / z, height: raw.height / z, bottom: raw.bottom / z}, W = innerWidth / z, H = innerHeight / z;
    spot.style.cssText = `display:block;left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    const tipW = Math.min(340, W - 24), below = r.bottom + 14 + 180 < H;
    const left = Math.max(12, Math.min(W - tipW - 12, r.left + r.width / 2 - tipW / 2));
    tip.style.cssText = `width:${tipW}px;left:${left}px;${below ? `top:${r.bottom + 14}px` : `bottom:${H - r.top + 14}px`}`;
  }
  function showTour(i) {
    tourStep = i;
    let box = document.getElementById('tour');
    if (i < 0 || i >= TOUR.length) { box?.remove(); tourStep = -1; if (state.gamify) { state.gamify.tourDone = true; save(); } return; }
    if (!box) { box = document.createElement('div'); box.id = 'tour'; box.className = 'tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.appendChild(box); }
    const step = TOUR[i];
    box.innerHTML = `<div class="tour-spot"></div><div class="tour-tip"><div class="tour-count">${i + 1} ${t('tourOf')} ${TOUR.length}</div><p>${h(L(step.en, step.bn))}</p><div class="tour-actions"><button type="button" class="plain" data-tour="skip">${t('tourSkip')}</button><button type="button" class="primary" data-tour="next">${i === TOUR.length - 1 ? t('tourDone') : t('tourNext')} </button></div></div>`;
    const target = document.querySelector(step.sel);
    if (target && target.scrollIntoView) { const r = target.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 90) target.scrollIntoView({block: 'center'}); }
    setTimeout(placeTour, 30);
    box.querySelector('[data-tour="next"]').focus();
  }
  if (typeof window.addEventListener === 'function') { window.addEventListener('resize', placeTour); window.addEventListener('scroll', placeTour, {passive: true}); }

  // ---------- events ----------
  document.addEventListener('click', event => {
    const tour = event.target.closest?.('[data-tour]');
    if (tour) { showTour(tour.dataset.tour === 'skip' ? -1 : tourStep + 1); return; }
    const el = event.target.closest?.('[data-gam]');
    if (!el) return;
    const a = el.dataset.gam;
    if (a === 'open') { view = 'achievements'; render(); window.scrollTo?.(0, 0); }
    else if (a === 'close') { view = null; render(); window.scrollTo?.(0, 0); }
    else if (a === 'goal') { state.gamify.goal = Number(el.dataset.value) || 60; state.gamify.goalShown = ''; save(); render(); }
  });
  document.addEventListener('keydown', event => { if (tourStep >= 0 && event.key === 'Escape') { event.preventDefault(); showTour(-1); } });

  // ---------- hooks into the app ----------
  if (typeof finishMock === 'function') {
    const originalFinish = finishMock;
    finishMock = function () {
      const before = state.mockSession && !state.mockSession.finishedAt;
      const result = originalFinish.apply(this, arguments);
      if (before && state.mockHistory && state.mockHistory[0]) {
        const m = state.mockHistory[0], gm = state.gamify || (state.gamify = {goal: 60, seen: [], level: 1});
        gm.mocks = (Number(gm.mocks) || 0) + 1;
        gm.mockRight = (Number(gm.mockRight) || 0) + (Number(m.right) || 0);
        gm.bestMock = Math.max(Number(gm.bestMock) || 0, m.total ? Math.round(m.right / m.total * 100) : 0);
        save();
      }
      return result;
    };
  }
  let lastViewKey = '';
  if (typeof render === 'function') {
    const originalRender = render;
    render = function () {
      originalRender.apply(this, arguments);
      try {
        // Smooth transition only when the screen changes, not on every small update.
        const key = [typeof tab !== 'undefined' ? tab : '', view, window.CCNA_TOOLS?.active?.(), window.CCNA_LABS?.active?.(), typeof accountInfo !== 'undefined' && accountInfo.signedIn, state.ready].join('|');
        if (key !== lastViewKey) { lastViewKey = key; document.querySelector('#app main')?.classList.add('view-enter'); }
        check();
        if (state.ready && state.gamify && !state.gamify.tourDone && tourStep < 0 && typeof tab !== 'undefined' && tab === 'today' && document.querySelector('.xp-card')) setTimeout(() => { if (tourStep < 0 && !state.gamify.tourDone) showTour(0); }, 450);
      } catch (e) {}
    };
  }

  window.CCNA_GAMIFY = {
    active: () => view === 'achievements', render: renderAchievements, todayCard, celebrate, reset: () => { view = null; }, open: () => { view = 'achievements'; },
    _test: {levelOf, xpForLevel, parts, totalXp, BADGES, context}
  };
})();
