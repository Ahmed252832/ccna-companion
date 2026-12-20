// Exam readiness: a per-domain readiness estimate, weak-topic finder and a single "study next" pick.
// Loaded after app.js; uses state, PATH, ALL_QUESTIONS, MOCK_BANK, MOCK_DOMAIN_BY_TOPIC, MOCK_QUOTAS, title, esc,
// localDate, dateFromKey, dueQuestions, mistakeQuestions, header and navigation from app.js at runtime.
(function () {
  'use strict';
  const T = {
    en: {
      title: 'Exam readiness', back: '← Back to today', details: 'Readiness details', next: 'Study next', also: 'Also worth doing',
      status: ['Just getting started', 'Building foundations', 'Getting close', 'In the exam-ready range'],
      domains: 'Exam domains', weight: 'of the exam', lessons: 'lessons', accuracy: 'accuracy', mock: 'last mock', noData: 'no practice yet',
      weak: 'Weak spots', weakNone: 'No weak spots yet. Finish a few lessons and quizzes and this list will point you to what needs work.',
      examIn: 'Exam in', days: 'days', examToday: 'Exam day!', examPast: 'Exam date has passed. Update it in Settings.', noExam: 'Set an exam date in Settings to see a countdown.',
      trend: 'Mock exam trend', trendNone: 'Take a mock exam to see your trend here.', go: 'Go',
      note: 'An estimate from your lessons, spaced-review strength, recent mock results and labs. It is not an official Cisco score; aim for 80%+ here and in mocks before you book.',
      quiz: 'Quiz', notPractised: 'lesson done, not practised yet', due: 'due', lowAcc: 'accuracy',
      recReview: n => `Clear ${n} due reviews`, recReviewSub: m => `About ${m} min. Reviews keep what you learned from fading.`,
      recMistakes: n => `Redo your ${n} mistakes`, recMistakesSub: 'Questions you missed recently. Two right answers in a row clears each one.',
      recTopic: x => `Quiz: ${x}`, recTopicSub: a => `Your weakest started topic${a == null ? '' : ` (${a}% accuracy)`}.`,
      recLab: x => `Lab: ${x}`, recLabSub: d => `Hands-on practice for ${d}.`,
      recMock: 'Take a full mock exam', recMockSub: d => (d == null ? 'You have not taken one yet. It shows which domains need work.' : `Your last one was ${d} days ago.`),
      recLesson: x => `Continue: ${x}`, recLessonSub: 'Your next lesson on the roadmap.',
      pace: (n, w) => `${n} lessons left · about ${w} per study day to finish in time`
    },
    bn: {
      title: 'পরীক্ষার প্রস্তুতি', back: '← আজকের পাতায় ফিরে যাও', details: 'প্রস্তুতির বিস্তারিত', next: 'এরপর পড়ো', also: 'এগুলোও করতে পারো',
      status: ['সবে শুরু', 'ভিত্তি তৈরি হচ্ছে', 'কাছাকাছি পৌঁছেছ', 'পরীক্ষার জন্য প্রস্তুত পর্যায়ে'],
      domains: 'পরীক্ষার বিভাগ', weight: 'পরীক্ষার অংশ', lessons: 'অধ্যায়', accuracy: 'নির্ভুলতা', mock: 'শেষ মক', noData: 'এখনো অনুশীলন নেই',
      weak: 'দুর্বল জায়গা', weakNone: 'এখনো দুর্বল জায়গা নেই। কয়েকটি অধ্যায় আর কুইজ শেষ করলে এই তালিকা দেখাবে কোথায় কাজ দরকার।',
      examIn: 'পরীক্ষা', days: 'দিন পরে', examToday: 'আজ পরীক্ষা!', examPast: 'পরীক্ষার তারিখ পেরিয়ে গেছে। সেটিংসে নতুন তারিখ দাও।', noExam: 'কাউন্টডাউন দেখতে সেটিংসে পরীক্ষার তারিখ দাও।',
      trend: 'মক পরীক্ষার ধারা', trendNone: 'ধারা দেখতে একটি মক পরীক্ষা দাও।', go: 'শুরু',
      note: 'তোমার অধ্যায়, spaced-review-এর শক্তি, সাম্প্রতিক মক ফল আর ল্যাব থেকে একটি অনুমান। এটি Cisco-র আনুষ্ঠানিক স্কোর নয়; পরীক্ষা বুক করার আগে এখানে আর মকে ৮০%+ লক্ষ্য রাখো।',
      quiz: 'কুইজ', notPractised: 'অধ্যায় শেষ, অনুশীলন হয়নি', due: 'বাকি', lowAcc: 'নির্ভুলতা',
      recReview: n => `${n}টি বাকি রিভিউ শেষ করো`, recReviewSub: m => `প্রায় ${m} মিনিট। রিভিউ শেখা জিনিস ভুলে যাওয়া আটকায়।`,
      recMistakes: n => `${n}টি ভুল আবার করো`, recMistakesSub: 'সম্প্রতি ভুল করা প্রশ্ন। টানা দুবার ঠিক হলে প্রতিটি খাতা থেকে সরে যাবে।',
      recTopic: x => `কুইজ: ${x}`, recTopicSub: a => `শুরু করা টপিকগুলোর মধ্যে সবচেয়ে দুর্বল${a == null ? '' : ` (${a}% নির্ভুল)`}।`,
      recLab: x => `ল্যাব: ${x}`, recLabSub: d => `${d}-এর হাতে-কলমে অনুশীলন।`,
      recMock: 'একটি পূর্ণ মক পরীক্ষা দাও', recMockSub: d => (d == null ? 'এখনো একটিও দাওনি। এটি দেখায় কোন বিভাগে কাজ দরকার।' : `শেষটি ${d} দিন আগে দিয়েছিলে।`),
      recLesson: x => `চালিয়ে যাও: ${x}`, recLessonSub: 'রোডম্যাপে তোমার পরের অধ্যায়।',
      pace: (n, w) => `${n}টি অধ্যায় বাকি · সময়মতো শেষ করতে প্রতি পড়ার দিনে প্রায় ${w}টি`
    }
  };
  const DOMAIN_NAMES = {
    en: ['Network Infrastructure & Connectivity', 'Switching & Network Access', 'IP Routing', 'Network Services & Security', 'AI, Operations & Management'],
    bn: ['নেটওয়ার্ক অবকাঠামো ও সংযোগ', 'Switching ও নেটওয়ার্ক অ্যাক্সেস', 'IP রাউটিং', 'নেটওয়ার্ক সার্ভিস ও নিরাপত্তা', 'AI, অপারেশন ও ব্যবস্থাপনা']
  };
  const FALLBACK = {fundamentals: 1, wireless: 1, switching: 2, routing: 3, services: 4, security: 4, automation: 5};
  const lang = () => (typeof state !== 'undefined' && state.lang === 'en' ? 'en' : 'bn');
  const t = k => T[lang()][k] ?? T.en[k];
  const h = v => (typeof esc === 'function' ? esc(v) : String(v));
  const num = n => (lang() === 'bn' ? String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(n));
  const pct = x => Math.round(Math.max(0, Math.min(1, x)) * 100);
  let view = null;

  let domainCache = null;
  function domainOf(item) {
    if (!domainCache) {
      domainCache = {};
      const votes = {};
      for (const q of (typeof MOCK_BANK !== 'undefined' ? MOCK_BANK : [])) { if (!q.domain) continue; (votes[q.topic] ??= {})[q.domain] = (votes[q.topic][q.domain] || 0) + 1; }
      for (const p of PATH) {
        if (typeof MOCK_DOMAIN_BY_TOPIC !== 'undefined' && MOCK_DOMAIN_BY_TOPIC[p.id]) { domainCache[p.id] = MOCK_DOMAIN_BY_TOPIC[p.id]; continue; }
        const v = votes[p.id];
        domainCache[p.id] = v ? Number(Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]) : (FALLBACK[p.domain] || 0);
      }
    }
    return domainCache[item.id] || 0;
  }
  const strength = s => { if (!s || !s.attempts) return 0; if (!s.streak) return 0.15; const ivl = Number.isFinite(s.ivl) ? s.ivl : 0; return Math.min(1, 0.45 + 0.18 * s.streak + (ivl >= 21 ? 0.2 : 0)); };
  const daysBetween = (a, b) => Math.round((dateFromKey(b) - dateFromKey(a)) / 86400000);

  function compute() {
    const stats = state.questionStats || {}, today = localDate(new Date()), done = new Set(state.done || []);
    const byTopic = {};
    for (const q of ALL_QUESTIONS) (byTopic[q.topic] ??= []).push(q);
    const topics = PATH.map(item => {
      const qs = byTopic[item.id] || [], tried = qs.filter(q => stats[q.id] && stats[q.id].attempts);
      let attempts = 0, correct = 0, sum = 0, due = 0;
      for (const q of tried) { const s = stats[q.id]; attempts += s.attempts; correct += s.correct; sum += strength(s); if (s.nextDue <= today) due++; }
      const target = Math.min(qs.length, 8);
      const qPart = qs.length ? sum / Math.max(tried.length, target, 1) : null;
      const isDone = done.has(item.id);
      const mastery = qPart == null ? (isDone ? 0.6 : 0) : 0.3 * (isDone ? 1 : 0) + 0.7 * qPart;
      return {item, domain: domainOf(item), questions: qs.length, tried: tried.length, accuracy: attempts ? Math.round(correct / attempts * 100) : null, due, done: isDone, mastery, started: isDone || tried.length > 0};
    }).filter(x => x.domain > 0);
    const mocks = (state.mockHistory || []).filter(m => m && m.total);
    const recent = mocks[0] && daysBetween(mocks[0].date, today) <= 30 ? mocks[0] : null;
    const labs = window.CCNA_LABS?.all ? CCNA_LABS.all() : [];
    const quotas = typeof MOCK_QUOTAS !== 'undefined' ? MOCK_QUOTAS : {1: 10, 2: 10, 3: 8, 4: 8, 5: 4};
    const totalQ = Object.values(quotas).reduce((a, b) => a + b, 0);
    const domains = [1, 2, 3, 4, 5].map(d => {
      const list = topics.filter(x => x.domain === d);
      const topicAvg = list.length ? list.reduce((a, x) => a + x.mastery, 0) / list.length : 0;
      const md = recent && recent.domains && recent.domains[d];
      const mockPct = md && md.total ? md.right / md.total : null;
      const dLabs = labs.filter(l => { const p = PATH.find(x => x.slug === l.topic); return p && domainOf(p) === d; });
      const labFrac = dLabs.length ? dLabs.filter(l => l.done).length / dLabs.length : 0;
      let score = mockPct == null ? topicAvg : 0.6 * topicAvg + 0.4 * mockPct;
      score = Math.min(1, score + 0.05 * labFrac);
      let attempts = 0, correct = 0;
      for (const x of list) for (const q of byTopic[x.item.id] || []) { const s = stats[q.id]; if (s && s.attempts) { attempts += s.attempts; correct += s.correct; } }
      return {d, name: DOMAIN_NAMES[lang()][d - 1], weight: (quotas[d] || 0) / totalQ, score, topics: list, lessonsDone: list.filter(x => x.done).length, lessons: list.length, accuracy: attempts ? Math.round(correct / attempts * 100) : null, mockPct, labs: dLabs};
    });
    const overall = domains.reduce((a, x) => a + x.weight * x.score, 0);
    const weak = topics.filter(x => x.started && x.mastery < 0.75).sort((a, b) => a.mastery - b.mastery || (a.accuracy ?? 101) - (b.accuracy ?? 101)).slice(0, 5);
    return {topics, domains, overall, weak, mocks, recent, labs, today};
  }

  function recommendations(r) {
    const out = [], due = dueQuestions().length, mistakes = typeof mistakeQuestions === 'function' ? mistakeQuestions().length : 0;
    if (due >= 8) out.push({icon: '🔁', title: t('recReview')(num(due)), sub: t('recReviewSub')(num(Math.max(2, Math.round(Math.min(due, 10) * 0.6)))), attrs: 'data-action="start-quiz" data-mode="review"'});
    if (mistakes >= 5) out.push({icon: '📕', title: t('recMistakes')(num(mistakes)), sub: t('recMistakesSub'), attrs: 'data-action="start-quiz" data-mode="mistakes"'});
    const weakQ = r.weak.find(x => x.questions > 0 && x.mastery < 0.5);
    if (weakQ) out.push({icon: '🎯', title: t('recTopic')(title(weakQ.item)), sub: t('recTopicSub')(weakQ.accuracy == null ? null : num(weakQ.accuracy)), attrs: `data-action="topic-quiz" data-id="${h(weakQ.item.id)}"`});
    const weakDomain = [...r.domains].sort((a, b) => a.score - b.score).find(d => d.labs.some(l => !l.done));
    if (weakDomain && (state.done || []).length >= 3) { const lab = weakDomain.labs.find(l => !l.done); out.push({icon: '🧪', title: t('recLab')(lab.title[lang() === 'en' ? 0 : 1]), sub: t('recLabSub')(weakDomain.name), attrs: `data-ready="lab" data-value="${h(lab.id)}"`}); }
    const lastMockDays = r.mocks[0] ? daysBetween(r.mocks[0].date, r.today) : null;
    if ((state.done || []).length >= Math.round(PATH.length * 0.25) && (lastMockDays == null || lastMockDays >= 14) && !(state.mockSession && !state.mockSession.finishedAt)) out.push({icon: '📝', title: t('recMock'), sub: t('recMockSub')(lastMockDays == null ? null : num(lastMockDays)), attrs: 'data-action="start-mock"'});
    if (due > 0 && due < 8) out.push({icon: '🔁', title: t('recReview')(num(due)), sub: t('recReviewSub')(num(Math.max(1, Math.round(due * 0.6)))), attrs: 'data-action="start-quiz" data-mode="review"'});
    const next = PATH.find(p => !(state.done || []).includes(p.id));
    if (next) out.push({icon: '📘', title: t('recLesson')(title(next)), sub: t('recLessonSub'), attrs: `data-ready="lesson"`});
    return out;
  }

  function ring(value, size = 120, stroke = 11) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = pct(value);
    const tone = p >= 80 ? 'good' : p >= 60 ? 'mid' : 'low';
    return `<svg class="ready-ring ${tone}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rr-track" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rr-fill" stroke-width="${stroke}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p / 100)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="50%" class="rr-num" dominant-baseline="central" text-anchor="middle">${num(p)}%</text></svg>`;
  }
  const statusText = v => t('status')[v < 0.35 ? 0 : v < 0.6 ? 1 : v < 0.8 ? 2 : 3];
  function examLine() {
    if (!state.target) return `<span class="muted">${t('noExam')}</span>`;
    const left = daysBetween(localDate(new Date()), state.target);
    if (left < 0) return `<span class="muted">${t('examPast')}</span>`;
    if (left === 0) return `<strong>${t('examToday')}</strong>`;
    return `<strong>${t('examIn')} ${num(left)} ${t('days')}</strong>`;
  }

  function todayCard() {
    const r = compute(), rec = recommendations(r)[0];
    return `<section class="card ready-card"><div class="ready-head">${ring(r.overall, 88, 9)}<div class="ready-text"><div class="eyebrow">${t('title')}</div><strong class="ready-status">${statusText(r.overall)}</strong><div class="small">${examLine()}</div>
      <div class="mini-domains" aria-hidden="true">${r.domains.map(d => `<span title="${h(d.name)}"><i style="height:${Math.max(8, pct(d.score))}%"></i></span>`).join('')}</div></div></div>
      ${rec ? `<button class="study-next" ${rec.attrs}><span class="sn-icon" aria-hidden="true">${rec.icon}</span><span class="sn-text"><small>${t('next')}</small><strong>${h(rec.title)}</strong></span><span aria-hidden="true">›</span></button>` : ''}
      <button class="linkish" data-ready="open">${t('details')} →</button></section>`;
  }

  function renderFull() {
    const r = compute(), recs = recommendations(r);
    const lessonsLeft = PATH.filter(p => !(state.done || []).includes(p.id)).length;
    let pace = '';
    if (state.target && lessonsLeft) {
      const left = daysBetween(localDate(new Date()), state.target);
      const studyDays = Math.max(1, Math.round(left * ((state.days || []).length || 6) / 7));
      if (left > 0) pace = `<p class="small muted">${t('pace')(num(lessonsLeft), num(Math.max(1, Math.ceil(lessonsLeft / studyDays * 10) / 10)))}</p>`;
    }
    const trend = r.mocks.slice(0, 5).reverse();
    return `<section class="card"><button class="back-link" data-ready="close">${t('back')}</button>
      <div class="ready-hero">${ring(r.overall, 132, 12)}<div><div class="eyebrow">${t('title')}</div><h2>${statusText(r.overall)}</h2><div>${examLine()}</div>${pace}</div></div>
      <p class="subtle">${t('note')}</p></section>
      ${recs.length ? `<section class="card"><h2>${t('next')}</h2><div class="rec-list">${recs.slice(0, 4).map((x, i) => `<button class="study-next ${i ? 'alt' : ''}" ${x.attrs}><span class="sn-icon" aria-hidden="true">${x.icon}</span><span class="sn-text"><strong>${h(x.title)}</strong><small>${h(x.sub)}</small></span><span aria-hidden="true">›</span></button>`).join('')}</div></section>` : ''}
      <section class="card"><h2>${t('domains')}</h2><div class="domain-list">${r.domains.map(d => `<details class="domain-row"><summary><div class="dr-top"><span class="dr-name">${num(d.d)}. ${h(d.name)}</span><span class="dr-pct">${num(pct(d.score))}%</span></div><div class="dr-bar"><span style="width:${pct(d.score)}%" class="${pct(d.score) >= 80 ? 'good' : pct(d.score) >= 60 ? 'mid' : 'low'}"></span></div><div class="dr-meta small muted">${num(Math.round(d.weight * 100))}% ${t('weight')} · ${num(d.lessonsDone)}/${num(d.lessons)} ${t('lessons')} · ${d.accuracy == null ? t('noData') : `${num(d.accuracy)}% ${t('accuracy')}`}${d.mockPct == null ? '' : ` · ${t('mock')} ${num(pct(d.mockPct))}%`}</div></summary>
        <div class="dr-topics">${d.topics.map(x => `<div class="dr-topic"><span class="dt-name">${x.done ? '✓ ' : ''}${h(title(x.item))}</span><span class="dt-bar"><i style="width:${pct(x.mastery)}%"></i></span>${x.questions ? `<button class="plain small-btn" data-action="topic-quiz" data-id="${h(x.item.id)}">${t('quiz')}</button>` : '<span></span>'}</div>`).join('')}</div></details>`).join('')}</div></section>
      <section class="card"><h2>${t('weak')}</h2>${r.weak.length ? `<div class="weak-list">${r.weak.map(x => `<div class="weak-row"><div><strong>${h(title(x.item))}</strong><div class="small muted">${x.tried ? `${x.accuracy}% ${t('lowAcc')}${x.due ? ` · ${num(x.due)} ${t('due')}` : ''}` : t('notPractised')}</div></div>${x.questions ? `<button class="secondary small-btn" data-action="topic-quiz" data-id="${h(x.item.id)}">${t('quiz')}</button>` : ''}</div>`).join('')}</div>` : `<p class="muted">${t('weakNone')}</p>`}</section>
      <section class="card"><h2>${t('trend')}</h2>${trend.length ? `<div class="mock-trend">${trend.map(m => { const p = Math.round(m.right / m.total * 100); return `<div class="mt-col"><span class="mt-n">${num(p)}%</span><span class="mt-bar ${p >= 80 ? 'good' : p >= 60 ? 'mid' : 'low'}" style="height:${Math.max(6, p)}%"></span><span class="mt-d">${h(m.date.slice(5))}</span></div>`; }).join('')}</div>` : `<p class="muted">${t('trendNone')}</p>`}</section>`;
  }

  document.addEventListener('click', event => {
    const el = event.target.closest?.('[data-ready]');
    if (!el) return;
    const a = el.dataset.ready;
    if (a === 'open') view = 'full';
    else if (a === 'close') view = null;
    else if (a === 'lab') { view = null; window.CCNA_TOOLS?.reset?.(); window.CCNA_REVIEW?.reset?.(); quiz = null; if (window.CCNA_LABS?.openLab) CCNA_LABS.openLab(el.dataset.value); tab = 'practice'; }
    else if (a === 'lesson') { view = null; tab = 'today'; render(); setTimeout(() => document.querySelector('.study-hub')?.scrollIntoView?.({behavior: 'smooth', block: 'start'}), 50); return; }
    render();
    window.scrollTo?.(0, 0);
  });
  // Recommendation buttons that reuse app actions (quizzes, mock) should leave the readiness view.
  document.addEventListener('click', event => { if (view && event.target.closest?.('[data-action="start-quiz"],[data-action="topic-quiz"],[data-action="start-mock"]')) view = null; }, true);

  window.CCNA_READY = {active: () => Boolean(view), render: renderFull, todayCard, reset: () => { view = null; }, open: () => { view = 'full'; }, compute, recommendations, _test: {domainOf, strength}};
})();
