// Browser test of the usability features: setup wizard, compact topic rows, practice search,
// styled confirm dialogs, quiz/mock keyboard shortcuts, desktop sidebar, and offline start-up.
// Needs Playwright: npm i -D playwright && npx playwright install chromium   (CHROME_PATH to use an installed Chrome)
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const mock = require('./support/mock-supabase.cjs');
const DIST = path.join(__dirname, '../dist');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json'};
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p); if (!f.startsWith(DIST) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(s);
});
const step = m => console.log('✓', m);

(async () => {
  await new Promise(r => server.listen(0, 'localhost', r));
  const URL0 = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {});
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, serviceWorkers: 'allow'});
  await ctx.route('https://nobfupbkdhdpuwpgwvpz.supabase.co/**', mock.route);
  await ctx.route(/youtube|netlify|cisco/, r => r.abort());
  mock.opts.confirm = false;
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto(URL0);
  await p.click('[data-action=language]');
  await p.click('[data-mode=signup]');
  await p.fill('#f-email', 'ux@example.com'); await p.fill('#f-password', 'Abcdef123'); await p.fill('#f-confirm', 'Abcdef123');
  await p.click('.auth-submit'); await p.waitForTimeout(500);

  // Setup wizard
  assert.match(await p.textContent('.wizard-label'), /Step 1 of 3/);
  assert.equal(await p.isVisible('[name=target]'), false);
  await p.fill('[name=minutes]', '45'); await p.press('[name=minutes]', 'Enter');
  assert.match(await p.textContent('.wizard-label'), /Step 2 of 3/, 'Enter moves to the next step instead of submitting');
  await p.click('[data-action=wizard-back]'); assert.match(await p.textContent('.wizard-label'), /Step 1 of 3/);
  await p.click('[data-action=wizard-next]'); await p.click('[data-action=wizard-next]');
  assert.ok(await p.isVisible('.wizard-submit'));
  await p.click('.wizard-submit'); await p.waitForTimeout(300);
  await p.waitForSelector('.tour-tip', {timeout: 3000});
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  assert.ok(!(await p.isVisible('.tour-tip')), 'Escape closes the tour');
  assert.match(await p.textContent('#timer-value'), /45:00/, 'values from every step are saved');
  step('three-step setup wizard (Enter advances, Back works, all steps saved)');

  // Desktop layout and Today
  const nav = await p.$eval('.tabs', el => { const r = el.getBoundingClientRect(); return {w: r.width, h: r.height}; });
  assert.ok(nav.w < 300 && nav.h > 700, 'navigation is a sidebar on desktop');
  assert.ok(await p.$('.today-grid .col-side'));
  assert.ok(await p.$('.study-hub [data-action=complete]'), 'mark complete sits next to the timer');
  assert.match(await p.textContent('.caught-up'), /caught up/);
  step('desktop sidebar, two-column Today, complete button beside the timer');

  // Compact topic rows
  await p.click('[data-tab=library]');
  await p.click('.topic-row:first-child .check-btn'); await p.waitForTimeout(100);
  assert.equal(await p.getAttribute('.topic-row:first-child .check-btn', 'aria-pressed'), 'true');
  await p.click('.topic-row:first-child .check-btn');
  assert.equal(await p.getAttribute('.topic-row:first-child .check-btn', 'aria-pressed'), 'false');
  step('topic rows toggle completion with one tap');

  // Practice search
  await p.click('[data-tab=practice]');
  await p.fill('#practice-search', 'ospf');
  const visible = await p.$$eval('#practice-list .practice-row', rows => rows.filter(r => !r.hidden).length);
  assert.ok(visible > 0 && visible < 10, `search narrows the list (${visible})`);
  await p.fill('#practice-search', 'zzzz-no-match'); assert.equal(await p.isVisible('#practice-empty'), true);
  await p.fill('#practice-search', '');
  step('practice topic search');

  // Quiz keyboard shortcuts
  await p.click('[data-action=start-quiz][data-mode=mixed]');
  assert.equal(await p.isVisible('.kbd-hint'), true);
  for (let i = 0; i < 5; i++) {
    if (await p.$('[data-action=choose-answer]:not([disabled])')) { await p.keyboard.press('1'); assert.ok(await p.$('[data-action=choose-answer].selected')); await p.keyboard.press('Enter'); }
    else { await p.keyboard.press('Enter'); await p.keyboard.press('1'); }
    await p.waitForTimeout(60);
    await p.keyboard.press('Enter'); await p.waitForTimeout(60);
  }
  assert.ok(await p.$('[data-action=end-quiz]') || await p.$('.big-number'), 'quiz reached its result');
  while (await p.$('[data-action=end-quiz]')) { await p.click('[data-action=end-quiz]'); await p.waitForTimeout(80); }
  step('quiz answered entirely from the keyboard');

  // Mock: arrows, styled confirm, Escape cancels
  await p.click('[data-action=start-mock]');
  await p.keyboard.press('2'); await p.keyboard.press('ArrowRight');
  assert.match(await p.textContent('.main'), /Question 2|প্রশ্ন 2|2 \/ 40|40 tir|of 40/i);
  await p.click('[data-action=mock-submit]');
  assert.ok(await p.isVisible('.modal'), 'styled dialog instead of the browser pop-up');
  await p.keyboard.press('Escape'); assert.equal(await p.$('.modal'), null);
  assert.ok(await p.$('[data-action=mock-submit]'), 'Escape cancels');
  await p.click('[data-action=mock-submit]'); await p.click('.modal [data-modal=yes]'); await p.waitForTimeout(200);
  assert.equal(await p.$('[data-action=mock-submit]'), null, 'confirm finishes the mock');
  await p.click('[data-action=mock-exit]').catch(() => {});
  step('mock: arrow keys, styled finish dialog, Escape cancels');

  // Practice tools: subnetting trainer and IOS command practice
  await p.click('[data-tab=practice]');
  await p.click('[data-tool=open-subnet]');
  await p.click('[data-tool=subnet-start][data-value=practice]');
  for (let i = 0; i < 4; i++) {
      if (await p.$('[data-tool=subnet-yesno]')) await p.keyboard.press('y'); else { await p.fill('#subnet-input', '1.2.3.4'); await p.keyboard.press('Enter'); }
    assert.ok(await p.$('.tool-feedback'), 'subnet feedback shown');
    assert.ok(await p.$('.tool-steps li'), 'step-by-step explanation shown');
    await p.keyboard.press('Enter');
  }
  await p.click('[data-tool=open-subnet]');
  assert.match(await p.textContent('.tool-stats'), /4/);
  await p.click('[data-tool=close]');
  await p.click('[data-tool=open-cli]');
  await p.click('[data-tool=cli-start]');
  const task = await p.textContent('.tool-task');
  await p.fill('#cli-input', 'zzz'); await p.keyboard.press('Enter');
  assert.match(await p.textContent('.tool-feedback'), /Not quite/);
  await p.keyboard.press('Enter');
  await p.click('[data-tool=cli-reveal]');
  assert.match(await p.textContent('.tool-feedback'), /Answer shown/);
  await p.click('[data-tool=open-cli]'); await p.click('[data-tool=cli-ref]');
  await p.fill('#cli-search', 'bpduguard');
  assert.equal((await p.$$('.ref-item')).length, 1, 'reference search narrows to one command');
  const overflow = await p.$eval('.ref-item', el => el.scrollWidth > el.clientWidth + 1);
  assert.equal(overflow, false, 'reference commands fit the card');
  await p.click('[data-tool=open-cli]'); await p.click('[data-tool=close]');
  await p.click('[data-action=start-quiz][data-mode=mixed]');
  assert.ok(await p.$('[data-action=end-quiz]') || await p.$('[data-action=reveal-answer]'), 'starting a quiz leaves the tool');
  while (await p.$('[data-action=end-quiz]')) { await p.click('[data-action=end-quiz]'); await p.waitForTimeout(60); }
  step('subnetting trainer, IOS command practice and reference');


  // Network lab: configure a router and ping
  await p.click('[data-tab=practice]'); await p.click('[data-lab=open-list]');
  assert.equal((await p.$$('[data-lab=open]')).length, 15, 'fifteen labs listed');
  await p.click('[data-lab=open][data-value=first-link]');
  for (const c of ['en', 'conf t', 'hostname R1', 'int g0/0', 'ip add 192.168.1.1 255.255.255.0']) { await p.fill('#lab-input', c); await p.press('#lab-input', 'Enter'); }
  await p.fill('#lab-input', 'do show ip int br'); await p.press('#lab-input', 'Enter');
  assert.match(await p.textContent('#lab-log'), /administratively down/, 'show command reflects config');
  await p.fill('#lab-input', 'no sh'); await p.press('#lab-input', 'Enter');
  await p.fill('#lab-ping-to', '192.168.1.1'); await p.click('[data-lab=ping]'); await p.waitForTimeout(300);
  assert.equal((await p.$$('.lab-objectives li.met')).length, 4, 'all lab objectives met');
  assert.ok(await p.isVisible('.celebrate-card'), 'lab completion is celebrated');
  const xp = await p.evaluate(() => CCNA_GAMIFY._test.totalXp(CCNA_GAMIFY._test.parts()));
  assert.ok(xp >= 120, 'lab adds XP');
  await p.click('[data-lab=list]'); await p.click('[data-lab=close]');
  // Achievements
  await p.click('[data-tab=today]'); assert.ok(await p.isVisible('.xp-card'), 'XP card on Today');
  await p.click('[data-gam=open]'); assert.ok((await p.$$('.badge-grid .badge')).length >= 20, 'badge grid');
  await p.click('[data-gam=goal][data-value="100"]');
  assert.equal(await p.evaluate(() => state.gamify.goal), 100, 'daily goal changes');
  await p.click('[data-gam=close]');
  step('network lab, XP, celebrations and achievements');


  // v3.15: search, readiness, smart review, saved questions, grades, text size, resume
  await p.click('[data-tab=today]');
  await p.keyboard.press('/');
  await p.waitForSelector('#srch-input');
  await p.fill('#srch-input', 'nat');
  assert.ok(await p.$('#srch [data-ux=lab][data-value=nat]'), 'search finds the NAT lab');
  await p.keyboard.press('Escape');
  assert.equal(await p.$('#srch'), null, 'Escape closes search');
  await p.click('[data-ux=search]'); await p.fill('#srch-input', 'pat');
  await p.click('#srch [data-ux=lab][data-value=nat]');
  assert.match(await p.textContent('.lab-card h2'), /PAT/, 'search result opens the lab');
  await p.click('.dev-tabs [data-value=R1]'); await p.fill('#lab-input', 'enable'); await p.press('#lab-input', 'Enter');
  await p.click('[data-tab=today]');
  assert.match(await p.textContent('.resume-card'), /Continue lab: Share one public address/, 'resume card offers the lab');
  await p.click('.resume-card [data-ux=lab]');
  assert.match(await p.textContent('#lab-log'), /Restored your saved configuration/, 'lab resumes from saved config');
  await p.click('[data-tab=today]');
  assert.ok(await p.isVisible('.ready-card'), 'readiness card on Today');
  await p.click('[data-ready=open]');
  assert.equal((await p.$$('.domain-row')).length, 5, 'five exam domains');
  await p.click('[data-ready=close]');
  await p.click('[data-tab=practice]');
  if (await p.$('[data-lab=list]')) { await p.click('[data-lab=list]'); await p.click('[data-lab=close]'); }
  assert.ok(await p.isVisible('.review-hub'), 'review hub replaces the old due card');
  assert.equal((await p.$$('.fc-col')).length, 7, '7-day forecast');
  await p.click('[data-action=start-quiz][data-mode=mixed]');
  await p.click('[data-action=toggle-save]');
  assert.ok(await p.isVisible('#q-note'), 'saving a question opens a note box');
  await p.fill('#q-note', 'my note'); await p.waitForTimeout(500);
  assert.equal(Object.values(await p.evaluate(() => state.saved))[0].note, 'my note');
  if (await p.$('[data-action=reveal-answer]')) { await p.click('[data-action=reveal-answer]'); assert.equal((await p.$$('[data-action=grade-flash]')).length, 4, 'four grades'); await p.click('[data-action=grade-flash][data-grade=again]'); }
  else { await p.click('[data-action=choose-answer]'); await p.click('[data-action=check-answer]'); }
  while (await p.$('[data-action=end-quiz]')) { await p.click('[data-action=end-quiz]'); await p.waitForTimeout(60); }
  await p.click('[data-rv=open][data-value=saved]');
  assert.match(await p.textContent('.rv-list'), /my note/, 'saved list shows the note');
  await p.click('[data-rv=close]');
  await p.click('[data-tab=settings]'); await p.click('[data-ux=text][data-value="1.25"]');
  assert.equal(await p.evaluate(() => document.body.style.zoom), '1.25', 'text size applies');
  await p.click('[data-ux=text][data-value="1"]');
  assert.equal(await p.evaluate(() => document.body.style.zoom), '', 'default text size');
  step('search, resume, readiness, smart review, saved notes, grades, text size');

  // Reset uses a danger dialog
  await p.click('[data-tab=settings]'); await p.click('[data-action=reset]');
  assert.ok(await p.$('.modal .danger-btn')); await p.click('.modal [data-modal=no]');
  assert.ok(await p.$('[data-tab=today]'), 'cancel keeps progress');
  step('reset asks with a clear danger dialog');

  // Offline start-up
  await p.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, {timeout: 10000});
  await p.reload(); await p.waitForTimeout(500);
  await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(500);
  assert.ok(await p.$('[data-tab=today]'), 'app opens without internet');
  await ctx.setOffline(false);
  step('opens offline from the service-worker cache');

  assert.deepEqual(errors, []);
  await browser.close(); server.close();
  console.log('UX E2E passed: setup wizard, desktop layout, compact rows, search, keyboard shortcuts, practice tools, first-run tour, network labs, XP and badges, search, readiness, smart review, text size, dialogs, offline.');
})().catch(error => { console.error('FAILED:', error.message); process.exit(1); });
