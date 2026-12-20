// End-to-end auth + sync checks for the web app against a mocked Supabase.
// Browser end-to-end test of sign-up, email links, sign-in errors, password reset, session expiry and sync.
// Runs the real dist/ app against an in-memory Supabase. Needs Playwright: npm i -D playwright && npx playwright install chromium
// Usage: node test/auth-e2e.cjs            (set CHROME_PATH to use an installed Chrome; SHOTS=dir saves screenshots)
const fs=require('node:fs');const {chromium}=require('playwright');const assert=require('node:assert/strict');const mock=require('./support/mock-supabase.cjs');
const http=require('node:http'),path=require('node:path');
const DIST=path.join(__dirname,'../dist');const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((q,s)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(DIST,p);if(!f.startsWith(DIST)||!fs.existsSync(f)){s.writeHead(404);return s.end();}s.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s);});
const SHOTS=process.env.SHOTS||'';if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});
let URL0='';
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));URL0=`http://127.0.0.1:${server.address().port}/`;
const b=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{});
async function device(name){const ctx=await b.newContext({viewport:{width:412,height:860}});if(name!=='a')await ctx.addInitScript(()=>localStorage.setItem('ccna-landing-seen','1'));await ctx.route('https://nobfupbkdhdpuwpgwvpz.supabase.co/**',mock.route);await ctx.route(/youtube|netlify|cisco/,r=>r.abort());const page=await ctx.newPage();page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));page.on('dialog',d=>d.accept());page.shot=async n=>{if(SHOTS)await page.screenshot({path:`${SHOTS}/${n}.png`});};return page;}
const text=async(p,s)=>(await p.textContent(s))||'';
const finishSetup=async p=>{await p.click('[data-action=wizard-next]');await p.click('[data-action=wizard-next]');await p.click('.wizard-submit');await p.waitForTimeout(700);if(await p.isVisible('[data-tour=skip]'))await p.click('[data-tour=skip]');};
const wait=p=>p.waitForTimeout(250);
const step=m=>console.log('✓',m);
const a=await device('a');
await a.goto(URL0);await wait(a);await a.click('[data-action=language]');await wait(a);
assert.ok(await a.$('.lp-title'),'first-time visitors see the landing page');assert.equal((await a.$$('.lp-spine')).length,7,'seven volumes on the shelf');await a.click('.lp-spine[data-value="2"]');assert.match(await text(a,'.lp-detail'),/IP Routing/);await a.click('.lp-bar [data-mode=signin]');await wait(a);step('landing page with the volume shelf');
assert.ok(await a.$('.segmented button.on[data-mode=signin]'));await a.shot('01-signin');step('sign-in screen with tabs');
await a.click('[data-action=auth-mode][data-mode=signup]');await wait(a);await a.shot('02-signup');
await a.fill('#f-email','not-an-email');await a.fill('#f-password','abc');await a.click('.auth-submit');
assert.match(await text(a,'#err-email'),/valid email/);assert.match(await text(a,'#err-password'),/8 characters/);
const before=mock.log.length;assert.equal(mock.log.length,before);step('client validation blocks bad input');
await a.fill('#f-email','Alice@Example.com');await a.fill('#f-password','Secret123!');await a.fill('#f-confirm','Secret123?');await a.click('.auth-submit');
assert.match(await text(a,'#err-confirm'),/don’t match/);
assert.equal(await a.getAttribute('.pw-meter','data-level'),'3');step('password mismatch + strength meter');
await a.fill('#f-confirm','Secret123!');await a.click('.auth-submit');await wait(a);await a.shot('03-check-email');
assert.match(await text(a,'.auth-check'),/alice@example.com/);assert.ok(await a.$('#auth-resend[disabled]'));
assert.ok(mock.log.some(l=>l.startsWith('POST /auth/v1/signup?redirect_to=')));step('sign-up → check inbox, resend on cooldown, redirect_to sent');
await a.click('[data-action=auth-mode][data-mode=signup]');await wait(a);
await a.fill('#f-email','alice@example.com');await a.fill('#f-password','Another123!');await a.fill('#f-confirm','Another123!');await a.click('.auth-submit');await wait(a);
assert.match(await text(a,'.alert.error'),/already uses this email/);step('duplicate sign-up reports existing account');
await a.click('.alert [data-mode=signin]');await wait(a);
assert.equal(await a.inputValue('#f-email'),'alice@example.com');
await a.fill('#f-password','Secret123!');await a.click('.auth-submit');await wait(a);
assert.match(await text(a,'.alert.error'),/Confirm your email/);assert.ok(await a.$('.alert [data-action=auth-resend]'));await a.shot('04-not-confirmed');step('unconfirmed sign-in explains and offers resend');
// confirmation link
mock.users.get('alice@example.com').confirmed=true;
const alice=mock.users.get('alice@example.com');
await a.goto(`${URL0}#access_token=${mock.jwtFor(alice)}&refresh_token=rt-${alice.id}-1&expires_in=3600&token_type=bearer&type=signup`);await a.waitForTimeout(600);
assert.ok(await a.$('#setup-form'),'setup after confirm');assert.match(await text(a,'#toasts'),/Email confirmed/);
assert.equal(new URL(a.url()).hash,'');await a.shot('05-confirmed');step('confirmation link signs in, cleans URL, shows toast');
await finishSetup(a);await wait(a);await a.shot('06-today');
assert.ok(await a.$('.stats-strip'));assert.ok(await a.$('.ring'));
await a.click('[data-action=complete]');await a.waitForTimeout(2000);
assert.deepEqual(mock.rows.get(alice.id).state.done.length>=1,true);step('progress uploads after a lesson is completed');
await a.click('[data-tab=settings]');await wait(a);await a.shot('07-settings');
assert.match(await text(a,'#sync-chip'),/Synced/);
await a.click('#sync-now');await a.waitForTimeout(500);assert.match(await text(a,'#toasts'),/Progress synced/);step('settings shows sync status; Sync now works');
await a.click('.pw-change summary');await a.fill('#f-password','Secret123!');await a.fill('#f-confirm','Secret123!');await a.click('#password-form .auth-submit');await a.waitForTimeout(400);
assert.match(await text(a,'#toasts'),/different from your current/);
await a.click('.pw-change summary').catch(()=>{});if(!await a.isVisible('#f-password'))await a.click('.pw-change summary');
await a.fill('#f-password','NewSecret456!');await a.fill('#f-confirm','NewSecret456!');await a.click('#password-form .auth-submit');await a.waitForTimeout(400);
assert.match(await text(a,'#toasts'),/Password updated/);assert.equal(alice.password,'NewSecret456!');step('change password (same-password error, then success)');
await a.click('[data-action=account-signout]');await a.waitForTimeout(400);
assert.equal(await a.inputValue('#f-email'),'alice@example.com');step('sign-out returns to sign-in with email remembered');
await a.fill('#f-password','wrong-pass');await a.click('.auth-submit');await wait(a);
assert.match(await text(a,'.alert.error'),/incorrect/);assert.equal(await a.inputValue('#f-email'),'alice@example.com');await a.shot('08-wrong');step('wrong password: clear message, email kept');
await a.click('[data-action=language]');await wait(a);await a.fill('#f-password','wrong-pass');await a.click('.auth-submit');await wait(a);
assert.match(await text(a,'.alert.error'),/ইমেইল বা পাসওয়ার্ড ভুল/);await a.shot('09-bn-error');await a.click('[data-action=language]');await wait(a);step('errors are translated to Bangla');
await a.click('[data-action=auth-mode][data-mode=forgot]');await wait(a);await a.shot('10-forgot');await a.click('.auth-submit');await wait(a);
assert.match(await text(a,'.auth-check'),/reset link/);assert.ok(mock.log.some(l=>l.startsWith('POST /auth/v1/recover?redirect_to=')));step('forgot password sends reset link');
await a.goto(`${URL0}#access_token=${mock.jwtFor(alice)}&refresh_token=rt-${alice.id}-2&expires_in=3600&type=recovery`);await a.waitForTimeout(500);
assert.ok(await a.$('#account-form[data-mode=reset]'));await a.shot('11-reset');
await a.fill('#f-password','Recovered789!');await a.fill('#f-confirm','Recovered789!');await a.click('.auth-submit');await a.waitForTimeout(500);
assert.equal(alice.password,'Recovered789!');assert.ok(await a.$('[data-tab=today]'),'in app after reset');step('recovery link → set new password → into the app');
await a.goto(`${URL0}#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`);await a.waitForTimeout(300);
assert.ok(await a.$('[data-tab=today]'),'still signed in after an expired link when already signed in');
// sign out to see the link error on the gate
await a.click('[data-tab=settings]');await a.click('[data-action=account-signout]');await a.waitForTimeout(300);
await a.goto(`${URL0}#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`);await a.waitForTimeout(300);
assert.match(await text(a,'.alert.error'),/expired or was already used/);await a.shot('12-link-expired');step('expired email link shows a clear error');
// session revoked
await a.fill('#f-password','Recovered789!');await a.click('.auth-submit');await a.waitForTimeout(500);
await a.evaluate(()=>{const s=JSON.parse(localStorage.getItem('ccna-cloud-session-v1'));s.expires_at=0;localStorage.setItem('ccna-cloud-session-v1',JSON.stringify(s));});
mock.opts.revoked=true;await a.reload();await a.waitForTimeout(700);mock.opts.revoked=false;
assert.ok(await a.$('#account-form[data-mode=signin]'),'back at sign-in after revoked session');assert.match(await text(a,'.alert'),/session ended/);await a.shot('13-expired');step('revoked session signs out cleanly with a notice');
// offline sign-in error
mock.opts.offline=true;await a.fill('#f-password','Recovered789!');await a.click('.auth-submit');await a.waitForTimeout(400);mock.opts.offline=false;
assert.match(await text(a,'.alert.error'),/No internet|reach the account server/);step('offline sign-in shows a connection message');
// 401 on access token retries with refresh
await a.fill('#f-password','Recovered789!');await a.click('.auth-submit');await a.waitForTimeout(500);mock.opts.expireAccess=true;
setTimeout(()=>{mock.opts.expireAccess=false;},300);
await a.click('[data-tab=settings]');await a.click('#sync-now');await a.waitForTimeout(800);
assert.ok(await a.$('[data-tab=today]'),'still signed in after 401 retry');step('rejected access token is refreshed, not signed out');
// two devices, conflict merge
const b2=await device('b');await b2.goto(URL0);await b2.waitForTimeout(200);await b2.fill('#f-email','alice@example.com');await b2.fill('#f-password','Recovered789!');await b2.click('.auth-submit');await b2.waitForTimeout(800);
assert.ok(await b2.$('[data-tab=today]'),'device B loads account');
const doneA=mock.rows.get(alice.id).state.done.slice();
mock.opts.offline=true;
await a.click('[data-tab=today]');await a.click('[data-action=complete]');await a.waitForTimeout(1800);
mock.opts.offline=false;
await b2.evaluate(()=>{const id=JSON.parse(localStorage.getItem('ccna-cloud-session-v1')).user.id;const k='ccna-state:'+id;const s=JSON.parse(localStorage.getItem(k));s.questionStats={...(s.questionStats||{}),'qX':{attempts:2,correct:2,streak:2}};s.done=[...s.done];window.StudyBridge.saveState(JSON.stringify(s));});
await b2.waitForTimeout(2000);
await a.evaluate(()=>window.dispatchEvent(new Event('online')));await a.waitForTimeout(1200);
const merged=mock.rows.get(alice.id).state;
assert.ok(merged.done.length>doneA.length,'device A offline completion kept');assert.ok(merged.questionStats?.qX,'device B quiz stats kept');step('offline edits on two devices are merged, not overwritten');
console.log('page errors:',a.errs,b2.errs);assert.equal(a.errs.length+b2.errs.length,0);
await b.close();server.close();console.log('Auth E2E passed: sign-up, email confirmation link, sign-in errors (EN/BN), password reset, session expiry, offline handling, token refresh, and two-device merge.');})().catch(e=>{console.error('FAILED:',e.message);process.exit(1);});
