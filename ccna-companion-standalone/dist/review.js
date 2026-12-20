// Smarter review: a review hub with a 7-day forecast, a mistake notebook and saved (bookmarked) questions.
// Loaded after app.js; uses state, save, render, esc, tr, ALL_QUESTIONS, PATH, dueQuestions, unseenQuestions,
// mistakeQuestions, savedQuestions, savedMap, saveToggle, badge and reviewDate from app.js at runtime.
(function () {
  'use strict';
  const T = {
    en: {
      hub: 'Smart review', dueToday: 'due today', start: 'Start review', mixed: 'Mixed practice', nothingDue: 'Nothing is due. Try mixed practice or your mistakes.',
      hubNote: 'Spaced repetition: cards you know well come back less often, cards you miss come back tomorrow.',
      next7: 'Next 7 days', mistakes: 'Mistake notebook', saved: 'Saved questions', unseen: 'new', learning: 'learning', mastered: 'mastered',
      back: '← Back to practice', mistakesIntro: 'Questions you missed recently. Answer one right twice in a row and it leaves the notebook.',
      savedIntro: 'Questions you starred, with your notes. Star any question during a quiz or in mock-exam review.',
      quizThese: 'Quiz these', practiceOne: 'Practise this', missed: 'Missed', times: '×', answer: 'Answer', why: 'Why',
      emptyMistakes: 'No mistakes to review. Questions you get wrong will collect here.', emptySaved: 'Nothing saved yet. Tap ☆ Save on any question.',
      showing: 'Showing the first', search: 'Search these questions…', note: 'Note', all: 'All'
    },
    bn: {
      hub: 'স্মার্ট রিভিউ', dueToday: 'আজ রিভিউ বাকি', start: 'রিভিউ শুরু করো', mixed: 'মিশ্র অনুশীলন', nothingDue: 'আজ কিছু বাকি নেই। মিশ্র অনুশীলন বা ভুলগুলো আবার করো।',
      hubNote: 'Spaced repetition: যা ভালো জানো তা কম ফিরে আসে, যা ভুল করো তা কালই ফিরে আসে।',
      next7: 'পরের ৭ দিন', mistakes: 'ভুলের খাতা', saved: 'সেভ করা প্রশ্ন', unseen: 'নতুন', learning: 'শিখছ', mastered: 'আয়ত্তে',
      back: '← প্র্যাকটিসে ফিরে যাও', mistakesIntro: 'সম্প্রতি যেসব প্রশ্ন ভুল করেছ। টানা দুবার ঠিক উত্তর দিলে প্রশ্নটি খাতা থেকে সরে যাবে।',
      savedIntro: 'তোমার তারা দেওয়া প্রশ্ন আর নোট। কুইজ বা মক পরীক্ষার রিভিউতে যেকোনো প্রশ্নে তারা দাও।',
      quizThese: 'এগুলোর কুইজ দাও', practiceOne: 'এটা অনুশীলন করো', missed: 'ভুল', times: 'বার', answer: 'উত্তর', why: 'কারণ',
      emptyMistakes: 'রিভিউ করার মতো ভুল নেই। ভুল উত্তরগুলো এখানে জমা হবে।', emptySaved: 'এখনো কিছু সেভ করা হয়নি। যেকোনো প্রশ্নে ☆ সেভ চাপো।',
      showing: 'প্রথম দেখানো হচ্ছে', search: 'এই প্রশ্নগুলোতে খোঁজো…', note: 'নোট', all: 'সব'
    }
  };
  const lang = () => (typeof state !== 'undefined' && state.lang === 'en' ? 'en' : 'bn');
  const t = k => T[lang()][k] ?? T.en[k];
  const h = v => (typeof esc === 'function' ? esc(v) : String(v));
  const num = n => (lang() === 'bn' ? String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(n));
  let view = null, query = '';
  const LIMIT = 60;

  function qText(q) {
    if (q.type === 'flash') return {q: lang() === 'bn' && q.bnQ ? q.bnQ : q.q, a: lang() === 'bn' && q.bnA ? q.bnA : q.a, why: ''};
    const x = q[lang()] || q.en;
    return {q: x[0], a: x[1][q.answer], why: x[2]};
  }
  function forecast() {
    const days = [];
    for (let i = 0; i < 7; i++) days.push({key: reviewDate(i), n: 0});
    for (const s of Object.values(state.questionStats || {})) {
      if (!s || !s.nextDue) continue;
      const idx = s.nextDue <= days[0].key ? 0 : days.findIndex(d => d.key === s.nextDue);
      if (idx >= 0) days[idx].n++;
    }
    return days;
  }
  function counts() {
    let learning = 0, mastered = 0;
    for (const s of Object.values(state.questionStats || {})) { if (!s || !s.attempts) continue; const ivl = Number.isFinite(s.ivl) ? s.ivl : (s.streak >= 3 ? 14 : 0); if (ivl >= 21) mastered++; else learning++; }
    return {learning, mastered, unseen: unseenQuestions().length};
  }

  function hubCard() {
    const due = dueQuestions().length, f = forecast(), max = Math.max(1, ...f.map(d => d.n)), c = counts();
    const mistakes = mistakeQuestions().length, saved = savedQuestions().length;
    const dayName = key => { const d = new Date(key + 'T12:00:00'); return d.toLocaleDateString(lang() === 'bn' ? 'bn-BD' : 'en-US', {weekday: 'narrow'}); };
    return `<section class="card review-hub">
      <div class="hub-top"><div><div class="eyebrow">${t('hub')}</div><div class="hub-due"><span class="big-number">${num(due)}</span><span class="muted">${t('dueToday')}</span></div></div>
      <div class="forecast" aria-label="${t('next7')}">${f.map((d, i) => `<div class="fc-col" title="${d.n}"><span class="fc-n">${d.n ? num(d.n) : ''}</span><span class="fc-bar ${i === 0 ? 'today' : ''}" style="height:${Math.round(6 + 44 * d.n / max)}px"></span><span class="fc-d">${h(dayName(d.key))}</span></div>`).join('')}</div></div>
      <p class="muted small">${t('hubNote')}</p>
      <div class="mastery-bar" aria-hidden="true"><span class="m-mastered" style="flex:${c.mastered}"></span><span class="m-learning" style="flex:${c.learning}"></span><span class="m-new" style="flex:${Math.max(c.unseen, 1)}"></span></div>
      <div class="mastery-legend small"><span><i class="m-mastered"></i>${num(c.mastered)} ${t('mastered')}</span><span><i class="m-learning"></i>${num(c.learning)} ${t('learning')}</span><span><i class="m-new"></i>${num(c.unseen)} ${t('unseen')}</span></div>
      <div class="resource-actions"><button class="primary" data-action="start-quiz" data-mode="review" ${due ? '' : 'disabled'}>${t('start')}${due ? ` (${num(Math.min(due, 10))})` : ''}</button><button class="secondary" data-action="start-quiz" data-mode="mixed">${t('mixed')}</button></div>
      ${due ? '' : `<p class="subtle">${t('nothingDue')}</p>`}
      <div class="review-links"><button class="review-link" data-rv="open" data-value="mistakes"><span class="rl-icon" aria-hidden="true">📕</span><span>${t('mistakes')}</span><strong>${num(mistakes)}</strong></button><button class="review-link" data-rv="open" data-value="saved"><span class="rl-icon" aria-hidden="true">★</span><span>${t('saved')}</span><strong>${num(saved)}</strong></button></div>
    </section>`;
  }

  function renderList() {
    const isM = view === 'mistakes';
    const all = isM ? mistakeQuestions() : savedQuestions();
    const ql = query.trim().toLowerCase();
    const list = ql ? all.filter(q => { const x = qText(q), note = (savedMap()[q.id] || {}).note || ''; return `${x.q} ${x.a} ${note}`.toLowerCase().includes(ql); }) : all;
    const m = savedMap();
    const items = list.slice(0, LIMIT).map(q => {
      const x = qText(q), s = state.questionStats[q.id], item = PATH.find(p => p.id === q.topic), wrong = s ? (Number.isFinite(s.wrong) ? s.wrong : s.attempts - s.correct) : 0;
      return `<article class="rv-item"><div class="row between wrap">${item ? badge(item) : '<span></span>'}${saveToggle(q)}</div>
        <h3 class="rv-q">${h(x.q)}</h3>
        <p class="rv-a"><strong>${t('answer')}:</strong> ${h(x.a)}</p>${x.why ? `<p class="subtle">${t('why')}: ${h(x.why)}</p>` : ''}
        ${m[q.id]?.note ? `<p class="rv-note"><strong>${t('note')}:</strong> ${h(m[q.id].note)}</p>` : ''}
        <div class="row between wrap rv-foot">${wrong ? `<span class="pill sun">${t('missed')} ${num(wrong)}${lang() === 'bn' ? ' ' : ''}${t('times')}</span>` : '<span></span>'}<button class="plain small-btn" data-action="start-quiz" data-mode="ids" data-topic="${h(q.id)}">${t('practiceOne')} →</button></div></article>`;
    }).join('');
    return `<section class="card"><button class="back-link" data-rv="close">${t('back')}</button><h2>${isM ? '📕 ' + t('mistakes') : '★ ' + t('saved')}</h2><p class="muted">${isM ? t('mistakesIntro') : t('savedIntro')}</p>
      ${all.length ? `<div class="resource-actions"><button class="primary" data-action="start-quiz" data-mode="${isM ? 'mistakes' : 'saved'}">${t('quizThese')} (${num(Math.min(all.length, isM ? 10 : 15))})</button></div><input class="search" id="rv-search" type="search" placeholder="${t('search')}" value="${h(query)}" autocomplete="off">` : ''}</section>
      ${all.length ? `<div class="rv-list">${items}</div>${list.length > LIMIT ? `<p class="subtle">${t('showing')} ${num(LIMIT)} / ${num(list.length)}</p>` : ''}` : `<div class="empty">${isM ? t('emptyMistakes') : t('emptySaved')}</div>`}`;
  }

  document.addEventListener('click', event => {
    const el = event.target.closest?.('[data-rv]');
    if (!el) return;
    const a = el.dataset.rv;
    if (a === 'open') { view = el.dataset.value === 'saved' ? 'saved' : 'mistakes'; query = ''; }
    else if (a === 'close') view = null;
    if (typeof render === 'function') render();
    window.scrollTo?.(0, 0);
  });
  document.addEventListener('input', event => {
    if (event.target?.id !== 'rv-search') return;
    query = event.target.value;
    const pos = event.target.selectionStart;
    render();
    const box = document.getElementById('rv-search');
    if (box) { box.focus(); try { box.setSelectionRange(pos, pos); } catch (e) {} }
  });

  window.CCNA_REVIEW = {
    active: () => Boolean(view), render: renderList, hubCard, reset: () => { view = null; query = ''; },
    open: kind => { view = kind === 'saved' ? 'saved' : 'mistakes'; query = ''; },
    _test: {forecast, counts, qText}
  };
})();
