#!/usr/bin/env node
/* =====================================================================
   Checks the three stage rule files against the LOCAL Firebase Database Emulator
   (never the live database). Fake members only: no real data.

     java -jar ~/.cache/firebase/emulators/firebase-database-emulator-v*.jar --port 9000 &
     node firebase-rules/check-rules.js

   Each row: who does what, and whether stage 1 / 2 / 3 should allow it.
   The ideas board database (MAT-26) is checked after the main one, in its own namespace,
   with ideas-stage1-fence.json / ideas-stage2-readonly.json / ideas-stage3-closed.json.
   ===================================================================== */
'use strict';
const HOST = process.env.EMU || 'http://127.0.0.1:9000';
const NS = 'matix-rules-check';
const NS_IDEAS = 'matix-ideas-check';
const SUF = '@users.matixthemathclub.com';
const fs = require('fs');
const path = require('path');

/* unsigned token: the emulator accepts it, the live database never would */
function tok(uid, email) {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  return b({ alg: 'none', typ: 'JWT' }) + '.' + b({ iss: 'https://securetoken.google.com/' + NS, aud: NS, sub: uid, user_id: uid,
    email, email_verified: false, iat: now, exp: now + 3600, auth_time: now, firebase: { sign_in_provider: 'password', identities: { email: [email] } } }) + '.';
}
const WHO = {
  old: null,                                        /* store app 1.2.4 / 1.2.5, website today: no token */
  bob: tok('bob', 'bob' + SUF),                     /* imported member, linked (uid = username) */
  ghadi: tok('ghadi', 'ghadi' + SUF),               /* forever owner */
  zed: tok('zed', 'zed' + SUF),                     /* owner by /roles */
  dave: tok('dave', 'dave' + SUF),                  /* banned, linked */
  thief: tok('R4nd0mUid_thief_0000000000aa', 'carl' + SUF), /* made an Auth account for carl, who is not linked yet */
  fake: tok('R4nd0mUid_fake_00000000000bb', 'ghadi' + SUF), /* Auth email of an owner, wrong uid */
  gmail: tok('ghadi', 'ghadi@gmail.com'),           /* right uid, wrong email domain */
  kid: tok('R4nd0mUid_newkid_000000000cc', 'newkid' + SUF), /* brand-new sign-up from 1.2.6 */
};
async function call(who, method, p, body, ns) {
  /* the apps send the token as ?auth=, like mxDbUrl in js/matix-auth.js */
  const q = `${HOST}${p}.json?ns=${ns || NS}` + (WHO[who] ? '&auth=' + WHO[who] : '');
  const headers = { 'Content-Type': 'application/json' };
  if (who === 'admin') headers.Authorization = 'Bearer owner';
  const r = await fetch(q, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return r.status;
}
const H = 'a'.repeat(64);
const SEED = {
  members: { bob: { passHash: H, joinedAt: 1 }, ghadi: { passHash: H }, zed: { passHash: H }, dave: { passHash: H }, carl: { password: 'mx2:x', joinedAt: 1 } },
  authLinks: { bob: 'bob', ghadi: 'ghadi', zed: 'zed', dave: 'dave' },
  directory: { bob: { joinedAt: 1 }, carl: { joinedAt: 1 } },
  roles: { zed: 'owner' }, bans: { dave: { by: 'ghadi' } },
  emailIndex: { k_bob: 'bob', k_ghadi: 'ghadi' },
  chats: { bob__ghadi: { messages: { m1: { text: 'x' } } } },
  chatVault: { bob: 'mx2:vault' },
  learn: { xp: { bob: 1 } }, arcade: { top: { g1: { bob: 5 } } }, site: { playstore: { on: true } },
  config: { minVersion: '1.2.6', legacyOpen: true, emailjs: { serviceId: 's' } },
  mxlive: { '111111': { meta: { host: 'bob' }, alive: 1 }, '222222': { meta: { host: 'bob' }, alive: { '.sv': 'timestamp' } } },
};
/* [who, method, path, body, stage1, stage2, stage3, steps done first]  (true = allowed) */
const CASES = [
  ['old', 'GET', '/', undefined, false, false, false],
  ['old', 'DELETE', '/members', undefined, false, false, false],
  ['old', 'PUT', '/spam', { x: 1 }, false, false, false],
  ['old', 'GET', '/members', undefined, true, true, false],
  ['old', 'GET', '/members/bob', undefined, true, true, false],
  ['old', 'PATCH', '/members/bob', { password: 'mx2:new', passHash: H }, true, true, false],
  ['old', 'PUT', '/members/oldjoin', { password: 'mx2:p', joinedAt: 2, testUser: true }, true, true, false],
  ['old', 'GET', '/bans/bob', undefined, true, true, false],
  ['old', 'POST', '/bugs', { t: 'x' }, true, true, false],
  ['old', 'PUT', '/learn/xp/bob', 5, true, true, false],
  ['old', 'PUT', '/roles/carl', 'owner', true, true, false],
  ['old', 'PUT', '/authLinks/carl', 'x', false, false, false],
  ['old', 'PUT', '/config/legacyOpen', true, false, false, false],
  ['old', 'PUT', '/config/minVersion', '9.9.9', false, false, false],
  ['old', 'PUT', '/config/emailjs', { serviceId: 's' }, true, true, false],
  ['old', 'GET', '/emailIndex', undefined, false, false, false],
  ['old', 'GET', '/emailIndex/k_bob', undefined, true, true, true],
  ['old', 'GET', '/authCodes', undefined, false, false, false],
  ['old', 'GET', '/chats', undefined, false, false, false],
  ['old', 'GET', '/chats/bob__ghadi', undefined, true, true, false],
  ['old', 'GET', '/arcade/top', undefined, true, true, true],
  ['old', 'GET', '/site', undefined, true, true, true],
  ['old', 'GET', '/config/minVersion', undefined, true, true, true],
  ['old', 'GET', '/directory/bob', undefined, true, true, true],
  ['bob', 'GET', '/members/bob', undefined, true, true, true],
  /* 1.2.8 (44): the Math Chat keys: the member only, never an owner, another member or an old app */
  ['bob', 'GET', '/chatVault/bob', undefined, true, true, true],
  ['bob', 'PUT', '/chatVault/bob', 'mx2:new', true, true, true],
  ['ghadi', 'GET', '/chatVault/bob', undefined, false, false, false],
  ['zed', 'GET', '/chatVault/bob', undefined, false, false, false],
  ['ghadi', 'PUT', '/chatVault/bob', 'mx2:x', false, false, false],
  ['old', 'GET', '/chatVault/bob', undefined, false, false, false],
  ['old', 'GET', '/chatVault', undefined, false, false, false],
  ['bob', 'GET', '/chatVault', undefined, false, false, false],
  ['bob', 'GET', '/members/carl', undefined, true, true, false],
  ['bob', 'GET', '/members', undefined, true, true, false],
  ['bob', 'PATCH', '/members/bob', { passHash: H, sessionRev: 3 }, true, true, true],
  ['bob', 'PATCH', '/members/bob', { password: 'mx2:p', passHash: H }, true, true, false],
  ['bob', 'PATCH', '/members/bob', { password: null, passHash: H }, true, true, true],
  ['bob', 'PATCH', '/members/bob', { twoFactor: { on: true, since: 5, backup: [{ salt: 'ab', h: H }] } }, true, true, true], /* MAT-33 */
  ['bob', 'PATCH', '/members/bob', { twoFactor: null }, true, true, true],
  ['bob', 'PATCH', '/members/bob', { twoFactor: 'x' }, false, false, false],
  ['bob', 'GET', '/directory', undefined, true, true, true],
  ['bob', 'POST', '/bugs', { t: 'x' }, true, true, true],
  ['bob', 'PUT', '/roles/bob', 'owner', true, true, false],
  ['bob', 'PUT', '/emailIndex/k_new', 'bob', true, true, true],
  ['bob', 'PUT', '/emailIndex/k_ghadi', 'bob', true, true, false],
  ['bob', 'PUT', '/emailAccounts/k_ghadi/bob', true, true, true, true],
  ['bob', 'PUT', '/emailAccounts/k_ghadi/ghadi', true, true, true, false],
  ['bob', 'GET', '/chats/bob__ghadi', undefined, true, true, true],
  ['bob', 'PUT', '/friends/bob/ghadi', true, true, true, true],
  ['bob', 'PUT', '/friends/carl/zed', true, true, true, false],
  ['ghadi', 'GET', '/members', undefined, true, true, true],
  ['ghadi', 'PUT', '/roles/carl', 'admin', true, true, true],
  ['ghadi', 'DELETE', '/friends/carl', undefined, true, true, true],
  ['zed', 'GET', '/members', undefined, true, true, true],
  ['dave', 'POST', '/bugs', { t: 'x' }, true, true, false],
  ['dave', 'GET', '/learn', undefined, true, true, true],
  ['thief', 'PUT', '/authLinks/carl', 'R4nd0mUid_thief_0000000000aa', false, false, false],
  ['thief', 'GET', '/members/carl', undefined, true, true, false],
  ['thief', 'GET', '/chats/bob__ghadi', undefined, true, true, false],
  ['fake', 'GET', '/members/ghadi', undefined, true, true, false],
  ['fake', 'GET', '/members', undefined, true, true, false],
  ['gmail', 'GET', '/members/ghadi', undefined, true, true, false],
  ['kid', 'PUT', '/authLinks/newkid', 'R4nd0mUid_newkid_000000000cc', true, true, true],
  ['kid', 'PUT', '/members/newkid', { passHash: H, joinedAt: 3 }, true, true, true, [['kid', 'PUT', '/authLinks/newkid', 'R4nd0mUid_newkid_000000000cc']]],
  ['kid', 'PUT', '/directory/newkid', { joinedAt: 3, testUser: true }, true, true, true, [['kid', 'PUT', '/authLinks/newkid', 'R4nd0mUid_newkid_000000000cc']]],
  /* the link must come first: once /members/newkid exists, nobody can link it any more */
  ['kid', 'PUT', '/authLinks/newkid', 'R4nd0mUid_newkid_000000000cc', false, false, false, [['old', 'PUT', '/members/newkid', { password: 'mx2:p' }]]],
  ['thief', 'PUT', '/authLinks/newkid', 'R4nd0mUid_thief_0000000000aa', false, false, false],
  ['old', 'PUT', '/mxlive/222222/players/p1', { name: 'Lina', score: 0 }, true, true, true],
  ['old', 'PUT', '/mxlive/222222/clk/p1', { '.sv': 'timestamp' }, true, true, true],
  ['old', 'PUT', '/mxlive/222222/meta', { host: 'carl' }, true, true, false],
  ['bob', 'PUT', '/mxlive/222222/pub', { state: 'q1' }, true, true, true],
  ['old', 'DELETE', '/mxlive/222222', undefined, true, true, false],
  ['old', 'DELETE', '/mxlive/111111', undefined, true, true, true],
  ['bob', 'PUT', '/mxlive/333333', { meta: { host: 'bob' }, pub: { state: 'lobby' } }, true, true, true],
  /* 🎄 live events: everybody sees the countdown; only owners plan and start; members write only their own play and rewards */
  ['old', 'GET', '/events/xmas', undefined, true, true, true],
  ['bob', 'PUT', '/events/xmas', { id: 'x', state: 'live' }, true, true, false],
  ['ghadi', 'PUT', '/events/xmas', { id: 'x', state: 'live' }, true, true, true],
  ['bob', 'PUT', '/eventPlays/x/bob', { score: 90, right: 9 }, true, true, true],
  ['bob', 'PUT', '/eventPlays/x/zed', { score: 999 }, true, true, false],
  ['bob', 'GET', '/eventPlays/x', undefined, true, true, true],
  ['bob', 'PUT', '/eventRewards/bob/x', { badge: true }, true, true, true],
  ['bob', 'PUT', '/eventRewards/zed/x', { badge: true }, true, true, false],
  /* app pages and old games are html: members read them, only owners write them */
  ...['/apppages', '/hubprojects'].flatMap((p) => [
    ['bob', 'GET', p, undefined, true, true, true],
    ['bob', 'POST', p, { name: 'x', html: 'x' }, true, true, false],
    ['bob', 'PUT', p + '/x/html', 'x', true, true, false],
    ['bob', 'DELETE', p + '/x', undefined, true, true, false],
    ['dave', 'POST', p, { name: 'x' }, true, true, false],
    ['old', 'POST', p, { name: 'x' }, true, true, false],
    ['ghadi', 'POST', p, { name: 'x', html: 'x' }, true, true, true],
    ['ghadi', 'DELETE', p + '/x', undefined, true, true, true],
    ['zed', 'POST', p, { name: 'x' }, true, true, true],
  ]),
];
async function seed(stage) {
  const rules = fs.readFileSync(path.join(__dirname, ['', 'stage1-fence.json', 'stage2-dual.json', 'stage3-locked.json'][stage]), 'utf8');
  let r = await fetch(`${HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules });
  if (!r.ok) throw new Error('rules not accepted: ' + (await r.text()));
  r = await call('admin', 'PUT', '/', SEED);
  if (r !== 200) throw new Error('seed ' + r);
}
/* ---------- ideas board database (separate project; the apps never send a token there) ---------- */
const IDEAS_SEED = {
  ideas: {
    i1: { text: 'A streak tracker', by: 'bob', at: 1, votes: 1 },
    i2: { text: 'Old idea', by: 'carl', at: 2, votes: 3, voters: { bob: true, zed: true } },
    i3: { text: 'Written before the shape checks', by: 'zed', at: 3, votes: 1, note: 'an extra field' },
  },
};
const IDEA_OK = { text: 'Multiplayer tournaments', by: 'bob', at: 1765600000000, votes: 1, voters: {} };
const IDEAS_CASES = [
  ['old', 'GET', '/', undefined, false, false, false],
  ['old', 'PUT', '/spam', { x: 1 }, false, false, false],
  ['old', 'GET', '/ideas', undefined, true, true, false],
  ['old', 'GET', '/ideas/i1', undefined, true, true, false],
  /* post, vote, delete exactly as the apps do (renderIdeas / loadIdeas in app.html) */
  ['old', 'POST', '/ideas', IDEA_OK, true, false, false],
  ['old', 'PATCH', '/ideas/i1', { votes: 2, voters: { bob: true } }, true, false, false],
  ['old', 'PATCH', '/ideas/i2', { votes: 4, voters: { bob: true, zed: true, dave: true } }, true, false, false],
  ['old', 'DELETE', '/ideas/i1', undefined, true, false, false],
  /* an idea saved earlier with an extra field can still be voted on and deleted */
  ['old', 'PATCH', '/ideas/i3', { votes: 2, voters: { bob: true } }, true, false, false],
  ['old', 'DELETE', '/ideas/i3', undefined, true, false, false],
  /* whole-branch writes */
  ['old', 'DELETE', '/ideas', undefined, false, false, false],
  ['old', 'PUT', '/ideas', { x: IDEA_OK }, false, false, false],
  /* shape checks */
  ['old', 'POST', '/ideas', Object.assign({}, IDEA_OK, { text: 'x'.repeat(2001) }), false, false, false],
  ['old', 'POST', '/ideas', Object.assign({}, IDEA_OK, { text: '' }), false, false, false],
  ['old', 'POST', '/ideas', Object.assign({}, IDEA_OK, { votes: 'lots' }), false, false, false],
  ['old', 'POST', '/ideas', Object.assign({}, IDEA_OK, { at: 'today' }), false, false, false],
  ['old', 'POST', '/ideas', Object.assign({}, IDEA_OK, { by: 5 }), false, false, false],
  ['old', 'POST', '/ideas', Object.assign({}, IDEA_OK, { voters: { bob: 'yes' } }), false, false, false],
  ['old', 'POST', '/ideas', Object.assign({}, IDEA_OK, { extra: 'x'.repeat(100) }), false, false, false],
  ['old', 'PUT', '/ideas/i1/text', 'x'.repeat(2001), false, false, false],
  /* a main-project token means nothing here (in the emulator it is just "signed in"): same answers */
  ['bob', 'GET', '/', undefined, false, false, false],
  ['bob', 'GET', '/ideas', undefined, true, true, false],
];
async function seedIdeas(stage) {
  const { files } = require('./build-ideas-rules.js');
  const rules = fs.readFileSync(path.join(__dirname, files[stage]), 'utf8');
  let r = await fetch(`${HOST}/.settings/rules.json?ns=${NS_IDEAS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules });
  if (!r.ok) throw new Error('ideas rules not accepted: ' + (await r.text()));
  r = await call('admin', 'PUT', '/', IDEAS_SEED, NS_IDEAS);
  if (r !== 200) throw new Error('ideas seed ' + r);
}
(async () => {
  let bad = 0;
  for (const stage of [1, 2, 3]) {
    for (const c of CASES) {
      await seed(stage); /* fresh data for every row */
      for (const pre of c[7] || []) await call('admin', pre[1], pre[2], pre[3]);
      const st = await call(c[0], c[1], c[2], c[3]);
      const allowed = st === 200, want = c[3 + stage];
      if (allowed !== want) { bad++; console.log(`stage ${stage} WRONG: ${c[0]} ${c[1]} ${c[2]} -> ${st} (wanted ${want ? 'allowed' : 'denied'})`); }
    }
    console.log(`stage ${stage}: ${CASES.length} rows checked`);
  }
  /* stage 2 with the switch off behaves like stage 3 for old apps */
  await seed(2); await call('admin', 'PUT', '/config/legacyOpen', false);
  for (const [w, m, p, b] of [['old', 'GET', '/members/bob'], ['old', 'POST', '/bugs', { t: 1 }]]) {
    const st = await call(w, m, p, b); if (st === 200) { bad++; console.log('stage 2 legacyOpen=false WRONG: ' + m + ' ' + p + ' allowed'); }
  }
  const st = await call('bob', 'GET', '/members/bob'); if (st !== 200) { bad++; console.log('stage 2 legacyOpen=false WRONG: bob cannot read own record'); }
  for (const stage of [1, 2, 3]) {
    for (const c of IDEAS_CASES) {
      await seedIdeas(stage);
      const st = await call(c[0], c[1], c[2], c[3], NS_IDEAS);
      const allowed = st === 200, want = c[3 + stage];
      if (allowed !== want) { bad++; console.log(`ideas stage ${stage} WRONG: ${c[0]} ${c[1]} ${c[2]} -> ${st} (wanted ${want ? 'allowed' : 'denied'})`); }
    }
    console.log(`ideas stage ${stage}: ${IDEAS_CASES.length} rows checked`);
  }
  console.log(bad ? `${bad} problem(s)` : 'all rows as expected');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
