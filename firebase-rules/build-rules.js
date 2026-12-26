#!/usr/bin/env node
/* =====================================================================
   Builds the Realtime Database rules for each lockdown stage (MAT-15 / MAT-22).

     node firebase-rules/build-rules.js        → writes stage1-fence.json,
                                                  stage2-dual.json, stage3-locked.json

   Nothing here talks to Firebase. Publishing is done by hand, one stage at a time.

   Who is who (stages 2 and 3)
   ---------------------------
   A member's Firebase Auth account has the email <username>@users.matixthemathclub.com.
   An email alone is not proof: anyone can make an Auth account for a name that has no
   Auth account yet. So a signed-in person only counts as <username> when
       /authLinks/<username> == their Auth uid.
   /authLinks is written once:
     - by the import tool (tools/firebase-auth-import) for every member that exists today
       (uid = username), or
     - by the app at sign-up, and only while /members/<username> does not exist yet,
   so nobody can claim an existing member who has not moved to Firebase Auth yet.

   Stage 2 keeps old apps working: anything they did without a token is still allowed
   while /config/legacyOpen is true (set it in the Firebase console, Data tab).
   Setting it to false (or deleting it) is the same as stage 3 and can be undone at once.
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const SUF = '@users.matixthemathclub.com';
const U = `auth.token.email.replace('${SUF}', '')`;
/* signed in with a Matix Auth account that is linked to that username */
const AUTHED = `(auth != null && auth.token.email.endsWith('${SUF}') && root.child('authLinks').child(${U}).val() === auth.uid)`;
const ME = (v) => `(${AUTHED} && ${U} === ${v})`;
const NOT_BANNED = `!root.child('bans').child(${U}).exists()`;
const MEMBER = `(${AUTHED} && ${NOT_BANNED})`;
const FOREVER_OWNERS = ['ghadi', 'yara', 'marwan']; /* same list as OWNERS in app.html and site.js */
const FOREVER = '(' + FOREVER_OWNERS.map((o) => `${U} === '${o}'`).join(' || ') + ')';
/* Stage 2: /roles can still be written without a token, so only the forever owners count as owners.
   Stage 3: /roles is owner-only, so an 'owner' role there counts too. */
const OWNER = (stage) => stage >= 3
  ? `(${AUTHED} && (${FOREVER} || root.child('roles').child(${U}).val() === 'owner'))`
  : `(${AUTHED} && ${FOREVER})`;
const SCHOOL_ADMIN = `(${AUTHED} && root.child('school_admins').child(${U}).exists())`;
const LEGACY = `root.child('config').child('legacyOpen').val() === true`;
/* config keys that only the console (stage 1) or an owner (stages 2-3) may set */
const LOCKED_CONFIG = ['legacyOpen', 'minVersion', 'oldAppNotice'];
const NOT_LOCKED_CONFIG = LOCKED_CONFIG.map((k) => `$k !== '${k}'`).join(' && ');

/* shared community data: any signed-in member who is not banned may read and write (as in the draft) */
const CONTENT = ['learn', 'profiles', 'calls', 'points', 'learnai', 'notifications',
  'point_requests', 'chatMeta', 'bugs', 'profile_comments', 'ideas', 'follows', 'lessons', 'home',
  'presence', 'member_notes', 'homework_done', 'hints', 'funny_memes', 'course', 'chatPing', 'call_invites',
  'student_of', 'homework', 'exercises', 'classes', 'friendReq', 'friendSent', 'schools', 'parents',
  'ai_chats', 'ai_memory' /* store app 1.2.4 only (Matix AI, removed in 1.2.5). No current code uses them:
                             remove both here, and their data, once 1.2.4 is no longer in use (MAT-29). */];

/* pages and games are html that runs inside the app: everybody signed in reads them, only owners write them */
const OWNER_HTML = ['hubprojects', 'apppages'];

function build(stage) {
  const owner = OWNER(stage);
  /* stage 1: everything the apps use stays open; stage 2: allowed with a token, or without one while legacyOpen */
  const L = (expr) => stage === 1 ? 'true' : stage === 2 ? `(${expr}) || ${LEGACY}` : expr;
  const memberOrOwner = `${MEMBER} || ${owner}`;
  const r = { '.read': false, '.write': false };

  for (const n of CONTENT) r[n] = { '.read': L(AUTHED), '$k': { '.write': L(memberOrOwner) } };
  for (const n of OWNER_HTML) r[n] = { '.read': L(AUTHED), '$k': { '.write': L(owner) } };

  /* arcade: leaderboards are shown on the website to visitors who are not signed in */
  r.arcade = { '.read': L(AUTHED), 'top': { '.read': true }, '$k': { '.write': L(memberOrOwner) } };
  /* owner-written lists everybody reads */
  for (const n of ['changelog', 'roles', 'bans']) r[n] = { '.read': L(AUTHED), '$k': { '.write': L(owner) } };
  /* teachers / school admins: self-service on the website (I'm a teacher, make a school), and school admins add teachers */
  for (const n of ['teachers', 'school_admins', 'teacher_school'])
    r[n] = { '.read': L(AUTHED), '$u': { '.write': L(`${ME('$u')} || ${owner} || ${SCHOOL_ADMIN}`) } };

  /* members: private. A member reads and writes only their own record; owners read and write all. */
  r.members = {
    '.read': L(owner),
    '$u': {
      '.read': L(`${ME('$u')} || ${owner}`),
      '.write': L(`(${ME('$u')} && ${NOT_BANNED}) || ${owner}`),
      /* the plain password is only kept for store apps 1.2.4 / 1.2.5; from stage 3 it can no longer be written */
      'password': { '.validate': stage >= 3 ? 'false' : 'newData.isString()' },
      'passHash': { '.validate': 'newData.isString() && newData.val().length === 64' },
      /* two-step sign-in (MAT-33): written by the member, or removed by the member or an owner */
      'twoFactor': { '.validate': "newData.child('on').isBoolean() && newData.child('since').isNumber()" },
    },
  };
  /* public part of the member list: names only (1.2.6 reads this instead of /members) */
  r.directory = {
    '.read': L(AUTHED),
    '$u': {
      '.read': true, /* "is this username taken?" before sign-up */
      '.write': L(`${ME('$u')} || ${owner}`),
      '.validate': "newData.hasChildren() && (!newData.child('joinedAt').exists() || newData.child('joinedAt').isNumber())",
    },
  };
  /* username -> Auth uid. Written once, never by an old app (see the header). */
  r.authLinks = {
    '$u': {
      '.read': `auth != null`,
      '.write': `(auth != null && auth.token.email === $u + '${SUF}' && !data.exists() && newData.val() === auth.uid && !root.child('members').child($u).exists()) || ${owner}`,
      '.validate': `newData.isString() && $u.matches(/^[a-z0-9_]{2,24}$/)`,
    },
  };
  /* email -> username (keys are SHA-256 of the email). Readable one key at a time, for sign-in by email. */
  r.emailIndex = {
    '.read': stage === 1 ? false : owner,
    '$k': {
      '.read': true,
      '.write': L(`(${AUTHED} && ((newData.exists() && newData.val() === ${U} && (!data.exists() || data.val() === ${U})) || (!newData.exists() && data.val() === ${U}))) || ${owner}`),
    },
  };
  /* every account on an email (MAT-33): /emailAccounts/<hash>/<user> = true. You can add or remove only yourself. */
  r.emailAccounts = {
    '.read': stage === 1 ? false : owner,
    '$k': { '.read': true, '$u': { '.write': L(`${ME('$u')} || ${owner}`), '.validate': 'newData.val() === true' } },
  };
  /* one-time codes. Stage 3: only your own (verify / change email while signed in).
     Forgot-password while signed out needs the server step described in the plan. */
  r.authCodes = { '.read': stage === 1 ? false : owner, '$u': { '.read': L(`${ME('$u')} || ${owner}`), '.write': L(`${ME('$u')} || ${owner}`) } };
  r.deletions = { '.read': L(owner), '$k': { '.write': L(owner) } };
  r.deletion_backups = { '.read': L(owner), '$k': { '.read': L(owner), '.write': L(owner) } };
  r.config = {
    '.read': L(AUTHED),
    /* read before sign-in: version gate, old-app notice, stage switch */
    'minVersion': { '.read': true }, 'oldAppNotice': { '.read': true }, 'legacyOpen': { '.read': true },
    '$k': { '.write': stage === 1 ? NOT_LOCKED_CONFIG : stage === 2 ? `${owner} || (${LEGACY} && ${NOT_LOCKED_CONFIG})` : owner },
  };
  /* website store buttons: shown to everybody */
  r.site = { '.read': true, '$k': { '.write': L(owner) } };
  /* sign-in screen words in store app 1.2.4 (read before sign-in) */
  r.siteContent = { '.read': true, '$k': { '.write': L(owner) } };
  r.site_prefs = { '$u': { '.read': L(`${ME('$u')} || ${owner}`), '.write': L(`${ME('$u')} || ${owner}`) } };
  r.friends = {
    '$u': {
      '.read': L(`${ME('$u')} || ${owner}`),
      '.write': L(owner), /* deleting an account removes the whole list */
      '$f': { '.write': L(`${ME('$u')} || ${ME('$f')} || ${owner}`) },
    },
  };
  r.e2eKeys = { '.read': L(AUTHED), '$u': { '.write': L(`${ME('$u')} || ${owner}`) } };
  /* 1.2.8 (44): each account's Math Chat keys, scrambled. Only the member themselves, in every stage: no owner,
     admin or teacher rule, so no app or website account can read another member's chats (the console still can). */
  r.chatVault = { '$u': { '.read': ME('$u'), '.write': ME('$u') } };
  const inChat = `($id.beginsWith(${U} + '__') || $id.endsWith('__' + ${U}))`;
  r.chats = {
    '.read': stage === 1 ? false : owner,
    '$id': {
      '.read': L(`(${AUTHED} && ${inChat}) || ${owner}`),
      '.write': L(`(${MEMBER} && ${inChat}) || ${owner}`),
    },
  };
  /* Matix Present: students join with a Game PIN and no account, so players / answers / heartbeat stay open.
     Only the teacher who opened the game changes its questions; anybody may remove a game nobody has had open for a minute. */
  const host = `(${AUTHED} && root.child('mxlive').child($pin).child('meta').child('host').val() === ${U})`;
  r.mxlive = stage === 1 ? { '.read': true, '$pin': { '.write': true } } : {
    '.read': true,
    '$pin': {
      '.write': L(`(!data.exists() && ${AUTHED} && newData.child('meta').child('host').val() === ${U}) || (!newData.exists() && (${host} || !data.child('alive').exists() || data.child('alive').val() < now - 60000)) || ${owner}`),
      'meta': { '.write': L(host) },
      'pub': { '.write': L(host) },
      'players': { '$pid': { '.write': true } },
      'ans': { '$i': { '$pid': { '.write': true } } },
      'alive': { '.write': true },
      'clk': { '$c': { '.write': true } }, /* clock sync (server timestamp) */
    },
  };
  r.mxhosts = stage === 1 ? { '.read': true, '$u': { '.write': true } } : {
    '$u': {
      '.read': L(`${ME('$u')} || ${owner}`),
      '.write': L(`${ME('$u')} || ${owner}`),
      '$pin': { '.write': `!newData.exists() && !root.child('mxlive').child($pin).exists()` },
    },
  };
  r.mxquiz = { '.read': L(AUTHED), '$u': { '.write': L(`${ME('$u')} || ${owner}`) } };
  /* 🎄 live events (Christmas 2026): the owner plans and starts them; everybody can see the countdown */
  r.events = { '.read': true, '$k': { '.write': L(owner) } };
  /* each member writes only their own score and rewards; everybody signed in sees the leaderboard */
  r.eventPlays = { '.read': L(AUTHED), '$e': { '$u': { '.write': L(`${ME('$u')} || ${owner}`) } } };
  r.eventRewards = { '.read': L(AUTHED), '$u': { '.read': L(`${ME('$u')} || ${owner}`), '.write': L(`${ME('$u')} || ${owner}`) } };

  if (stage === 1) {
    /* Stage 1 keeps every list the store apps and the website read today, except the ones nobody reads as a whole. */
    for (const n of Object.keys(r)) {
      if (n.startsWith('.')) continue;
      if (!('.read' in r[n]) && !['authLinks', 'site_prefs', 'friends', 'chatVault'].includes(n)) r[n]['.read'] = true;
    }
    r.friends['.read'] = true;
    r.site_prefs['.read'] = true;
    r.members['.read'] = true;
  }
  return { rules: r };
}

const out = path.join(__dirname);
const files = { 1: 'stage1-fence.json', 2: 'stage2-dual.json', 3: 'stage3-locked.json' };
for (const s of [1, 2, 3]) {
  const json = JSON.stringify(build(s), null, 2) + '\n';
  fs.writeFileSync(path.join(out, files[s]), json);
  console.log(files[s], (json.length / 1024).toFixed(1) + ' KB');
}
/* the ideas board database (separate Firebase project, MAT-26) */
require('./build-ideas-rules.js').writeAll();
module.exports = { build };
