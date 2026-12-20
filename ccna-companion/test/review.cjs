// Checks spaced-repetition grading, the mistake notebook, saved questions and the readiness estimate.
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const asset = file => fs.readFileSync(path.join(__dirname, '../app/src/main/assets', file), 'utf8');
const handlers = {}, nodes = {app: {innerHTML: ''}}, storage = new Map();
const context = vm.createContext({
  console, Date, Intl, Number, String, Math, JSON, Set, setTimeout, clearTimeout, setInterval() {},
  scrollTo() {}, open() {},
  localStorage: {getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v)},
  document: {documentElement: {lang: '', dataset: {}}, body: {style: {}}, getElementById: id => nodes[id], querySelector: () => null, addEventListener: (type, fn) => { (handlers[type] ??= []).push(fn); }},
  confirm: () => true
});
context.window = context;
for (const f of ['topics.js', 'videos.js', 'practice.js', 'flashcards.js', 'v2_flashcards.js', 'mock.js', 'mock_scenarios.js', 'mock_variants.js', 'app.js', 'tools.js', 'labs.js', 'review.js', 'ready.js']) vm.runInContext(asset(f), context);
const run = code => vm.runInContext(code, context);
run('state.ready=true;state.lang="en";');

// Grading: Again → 1 day, Good on a new card → 3, then 7, then grows by ease; Hard grows slowly; Easy jumps.
const q = run('FLASHCARDS[0]');
const ivl = () => run(`state.questionStats[${JSON.stringify(q.id)}].ivl`);
run(`recordResult(FLASHCARDS[0], true, 'good')`); assert.equal(ivl(), 3);
run(`recordResult(FLASHCARDS[0], true, 'good')`); assert.equal(ivl(), 7);
run(`recordResult(FLASHCARDS[0], true, 'good')`); assert.equal(ivl(), 18, '7 × 2.5 rounded');
run(`recordResult(FLASHCARDS[0], false, 'again')`); assert.equal(ivl(), 1);
assert.equal(run(`state.questionStats[${JSON.stringify(q.id)}].ease`), 2.3, 'a lapse lowers ease');
assert.equal(run(`state.questionStats[${JSON.stringify(q.id)}].nextDue`), run('reviewDate(1)'));
assert.equal(run(`scheduleFor(null,'easy').ivl`), 5);
assert.equal(run(`scheduleFor({ivl:10,ease:2.5},'hard').ivl`), 12);
assert.equal(run(`scheduleFor({streak:2},'good').ivl`), 18, 'old stats without ivl keep their place in the schedule');
assert.ok(run(`scheduleFor({ivl:170,ease:3},'easy').ivl`) <= 180, 'intervals are capped');

// Mistake notebook: a miss adds the question; two right answers in a row clear it.
assert.equal(run(`mistakeQuestions().some(x=>x.id===${JSON.stringify(q.id)})`), true);
run(`recordResult(FLASHCARDS[0], true, 'good')`);
assert.equal(run(`mistakeQuestions().some(x=>x.id===${JSON.stringify(q.id)})`), true, 'one right answer is not enough');
run(`recordResult(FLASHCARDS[0], true, 'good')`);
assert.equal(run(`mistakeQuestions().some(x=>x.id===${JSON.stringify(q.id)})`), false);
assert.equal(run(`state.questionStats[${JSON.stringify(q.id)}].wrong`), 1);
run(`state.questionStats["legacy"]={attempts:3,correct:1,streak:0,nextDue:"2000-01-01"}`);
assert.equal(run('isMistake(state.questionStats["legacy"])'), true, 'legacy stats count wrong answers from attempts');

// Saved questions and quiz modes.
run(`savedMap()[QUESTIONS[0].id]={note:'n',at:'2026-01-01'};savedMap()[QUESTIONS[1].id]={note:'',at:'2026-02-01'}`);
assert.deepEqual(Array.from(run('savedQuestions().map(x=>x.id)')), [run('QUESTIONS[1].id'), run('QUESTIONS[0].id')], 'newest saved first');
run('startQuiz("saved")'); assert.equal(run('quiz.ids.length'), 2);
run(`startQuiz("ids", QUESTIONS[3].id)`); assert.deepEqual(Array.from(run('quiz.ids')), [run('QUESTIONS[3].id')]);
run('quiz=null');

// Readiness: five domains whose weights sum to 1, a score between 0 and 1, and sensible recommendations.
const r0 = run('CCNA_READY.compute()');
assert.equal(r0.domains.length, 5);
assert.ok(Math.abs(r0.domains.reduce((a, d) => a + d.weight, 0) - 1) < 1e-9);
assert.ok(r0.overall >= 0 && r0.overall < 0.1, 'a fresh account starts near zero');
assert.equal(run('CCNA_READY._test.domainOf(PATH.find(p=>p.id==="v2-ai"))'), 5);
assert.equal(run('CCNA_READY._test.domainOf(PATH.find(p=>p.slug==="ospf-1"))'), 3);
assert.ok(run('PATH.every(p=>p.domain==="review"||CCNA_READY._test.domainOf(p)>0)'), 'every study topic maps to a domain');
run(`state.done=PATH.slice(0,40).map(p=>p.id);for(const x of ALL_QUESTIONS.filter(x=>state.done.includes(x.topic)))state.questionStats[x.id]={attempts:3,correct:3,streak:3,ivl:25,ease:2.6,nextDue:reviewDate(20),wrong:0,last:1};state.mockHistory=[{date:localDate(new Date()),right:34,total:40,answered:40,domains:{1:{right:9,total:10},2:{right:9,total:10},3:{right:7,total:8},4:{right:6,total:8},5:{right:3,total:4}}}]`);
const r1 = run('CCNA_READY.compute()');
assert.ok(r1.overall > r0.overall + 0.3, `readiness rises with progress (${r1.overall.toFixed(2)})`);
assert.ok(r1.domains.every(d => d.score >= 0 && d.score <= 1));
const recs = run('CCNA_READY.recommendations(CCNA_READY.compute())');
assert.ok(recs.length > 0 && recs.every(x => x.title && x.attrs));
assert.match(run('CCNA_READY.todayCard()'), /ready-ring/);
assert.match(run('CCNA_REVIEW.hubCard()'), /fc-col/);
console.log('Review test passed: Again/Hard/Good/Easy scheduling, legacy stats, mistake notebook, saved questions, quiz modes, readiness domains and recommendations.');
