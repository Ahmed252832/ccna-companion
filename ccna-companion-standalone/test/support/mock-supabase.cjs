// Mock Supabase (auth + user_progress) for Playwright route interception.
const users = new Map(); // email -> {id,password,confirmed}
const rows = new Map();
let n = 0;
function bearerUser(h){const t=(h||'').replace(/^Bearer /,'');if(t.startsWith('eyJ')){try{const c=JSON.parse(Buffer.from(t.split('.')[1],'base64url').toString());return [...users.values()].find(x=>x.id===c.sub)||null;}catch{return null;}}const m=/^at-(.+)-\d+$/.exec(t);return m?[...users.values()].find(x=>x.id===m[1])||null:null;}
function jwtFor(u){const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');return b({alg:'HS256'})+'.'+b({sub:u.id,email:u.email,exp:Math.floor(Date.now()/1000)+3600})+'.sig';}
function json(status, data) { return {status, contentType: 'application/json', body: data === null ? '' : JSON.stringify(data)}; }
function session(u) { return {access_token: 'at-' + u.id + '-' + (++n), refresh_token: 'rt-' + u.id + '-' + n, expires_in: 3600, token_type: 'bearer', user: {id: u.id, email: u.email, identities: [{}]}}; }
const opts = {confirm: true};
const log = [];
function handle(method, url, body, headers) {
  const u = new URL(url); const p = u.pathname;
  if (p === '/auth/v1/signup') {
    const ex = users.get(body.email);
    if (ex) return json(200, {id: 'fake', email: body.email, identities: []});
    if ((body.password || '').length < 6) return json(422, {code: 'weak_password', msg: 'Password should be at least 6 characters.'});
    const user = {id: 'u' + users.size + '-' + body.email.split('@')[0], email: body.email, password: body.password, confirmed: !opts.confirm};
    users.set(body.email, user);
    return opts.confirm ? json(200, {id: user.id, email: user.email, identities: [{}]}) : json(200, session(user));
  }
  if (opts.offline) return 'offline';
  if (p === '/auth/v1/token' && u.searchParams.get('grant_type') === 'password') {
    const user = users.get(body.email);
    if (!user || user.password !== body.password) return json(400, {code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials'});
    if (!user.confirmed) return json(400, {code: 'email_not_confirmed', error_code: 'email_not_confirmed', msg: 'Email not confirmed'});
    return json(200, session(user));
  }
  if (p === '/auth/v1/token' && u.searchParams.get('grant_type') === 'refresh_token') {
    const m = /^rt-(.+)-\d+$/.exec(body.refresh_token || '');
    const user = m && [...users.values()].find(x => x.id === m[1]);
    if (!user || opts.revoked) return json(400, {code: 'refresh_token_not_found', error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found'});
    return json(200, session(user));
  }
  if (p === '/auth/v1/recover') return json(200, {});
  if (p === '/auth/v1/resend') return json(200, {});
  if (p === '/auth/v1/logout') return json(204, null);
  if (p === '/auth/v1/user' && method === 'GET') {
    const user = bearerUser(headers.authorization);
    return user ? json(200, {id: user.id, email: user.email}) : json(401, {msg: 'invalid JWT'});
  }
  if (p === '/auth/v1/user' && method === 'PUT') {
    const user = bearerUser(headers.authorization);
    if (!user) return json(401, {msg: 'invalid JWT'});
    if (body.password && body.password === user.password) return json(422, {code: 422, error_code: 'same_password', msg: 'New password should be different from the old password.'});
    if (body.password) user.password = body.password;
    return json(200, {id: user.id, email: user.email});
  }
  if (p === '/rest/v1/user_progress') {
    const bu = bearerUser(headers.authorization);
    if (!bu || opts.expireAccess) return json(401, {message: 'JWT expired', code: 'PGRST301'});
    const uid = bu.id;
    if (method === 'GET') { const id = (u.searchParams.get('user_id') || '').slice(3); if (id !== uid) return json(200, []); return json(200, rows.has(id) ? [{state: rows.get(id).state, updated_at: rows.get(id).updated_at}] : []); }
    if (method === 'POST') { if (body.user_id !== uid) return json(403, {message: 'RLS'}); const at=new Date(Date.now()+(++n)).toISOString(); rows.set(uid, {state: body.state, updated_at: at}); return (headers.prefer||'').includes('return=representation') ? json(201, [{updated_at: at}]) : json(201, null); }
    if (method === 'PATCH') { const id = (u.searchParams.get('user_id') || '').slice(3); if (id !== uid) return json(403,{}); const cur = rows.get(uid); if (!cur || 'eq.' + cur.updated_at !== u.searchParams.get('updated_at')) return json(200, []); const at=new Date(Date.now()+(++n)).toISOString(); rows.set(uid, {state: body.state, updated_at: at}); return json(200, [{updated_at: at}]); }
  }
  return json(404, {msg: 'mock: unhandled ' + method + ' ' + p});
}
module.exports = {users, rows, opts, jwtFor, log, async route(route) {
  const r = route.request(); log.push(r.method()+' '+new URL(r.url()).pathname+new URL(r.url()).search); let body = {}; try { body = JSON.parse(r.postData() || '{}'); } catch {}
  const h0 = handle(r.method(), r.url(), body, r.headers()); if (h0 === 'offline') return route.abort('internetdisconnected');
  await route.fulfill({...h0, headers: {'access-control-allow-origin': '*'}});
}};
