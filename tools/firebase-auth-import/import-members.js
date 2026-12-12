#!/usr/bin/env node
/* =====================================================================
   One-time move of every existing Matix member into Firebase Auth (MAT-22).

   Reads a JSON export of the database that YOU made (Firebase console →
   Realtime Database → ⋮ → Export JSON), and writes files for you to apply.
   It never connects to Firebase itself and prints counts only: no usernames,
   passwords, hashes or emails.

     node tools/firebase-auth-import/import-members.js <export.json> [outDir]

   Files written to outDir (default: ./matix-auth-import-out, readable by you only):
     auth-users.json      → firebase auth:import auth-users.json --hash-algo=SHA256 --rounds=1
                              --hash-input-order=SALT_FIRST --project matix-1d538
     db-links.json        → firebase database:update / db-links.json --project matix-1d538
                              (writes /authLinks/<u> = <u> and /directory/<u> = {joinedAt, testUser}; touches nothing else)
     strip-passwords.json → stage 3 only: removes the plain "password" field from every member
                              (firebase database:update / strip-passwords.json)
     skipped.txt          → usernames that were not moved, with the reason (stays on your machine)

   Why the same password keeps working: the apps store
       passHash = SHA-256("matix:" + username + ":" + password)
   which is Firebase Auth's SHA256 import with salt "matix:<username>:" put before the password
   (SALT_FIRST) and 1 round. Firebase Auth then checks the password itself; it has no
   6-character minimum for imported hashes at sign-in (check this with step 0 of the plan).

   Which password wins: store app 1.2.4 changes and resets passwords by writing only the plain
   "password", leaving an older passHash behind. So when the plain password is there, it is the
   current one and the hash is made from it.

   Run it again later (it is safe to repeat): members who joined from an old app since the last
   run, or changed their password in an old app, are moved again. auth:import replaces an Auth
   account with the same uid. Members who signed up with 1.2.6 (their /authLinks uid is not their
   username) are left alone: the app keeps their Auth password itself.
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const SUF = '@users.matixthemathclub.com';
const [, , inFile, outArg] = process.argv;
if (!inFile) { console.error('usage: node import-members.js <export.json> [outDir]'); process.exit(2); }
const outDir = outArg || path.resolve('matix-auth-import-out');

/* the app's own unscrambler (password and email are scrambled with mx2: / mx1:) */
const cryptFile = path.join(__dirname, '../../app/src/main/assets/js/matix-crypt.js');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(cryptFile, 'utf8'), sandbox, { filename: 'matix-crypt.js' });
const W = sandbox.window;
if (typeof W.mxDec !== 'function') { console.error('could not load mxDec from matix-crypt.js'); process.exit(2); }

const db = JSON.parse(fs.readFileSync(inFile, 'utf8'));
const members = db.members || db; /* a whole-database export, or an export of /members only */
const links = db.authLinks || {};
if (!db.members) console.log('note: no "members" key found, treating the file as an export of /members');

const sha256hex = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const users = [], linkUpdate = {}, strip = {}, skipped = [];
const count = { moved: 0, fromPlain: 0, staleHashFixed: 0, fromHash: 0, signedUpIn126: 0, noPassword: 0, badName: 0, short: 0 };

for (const u of Object.keys(members).sort()) {
  const m = members[u];
  if (!m || typeof m !== 'object') continue;
  if ('password' in m) strip['members/' + u + '/password'] = null;
  /* the public name list (1.2.6 reads it instead of /members): every member, with or without a password */
  linkUpdate['directory/' + u] = { joinedAt: typeof m.joinedAt === 'number' ? m.joinedAt : null, testUser: m.testUser !== false };
  if (!/^[a-z0-9_]{1,64}$/.test(u)) { count.badName++; skipped.push(u + '\tusername has characters Auth uids cannot take; move by hand'); continue; }
  if (links[u] && links[u] !== u) { count.signedUpIn126++; continue; }
  let hash = null, plain = null;
  if (typeof m.password === 'string' && m.password !== '') {
    plain = W.mxDec(m.password);
    if (typeof plain !== 'string' || plain === '') plain = null;
  }
  if (plain !== null) {
    hash = sha256hex('matix:' + u + ':' + plain);
    count.fromPlain++;
    if (typeof m.passHash === 'string' && m.passHash !== hash) count.staleHashFixed++;
    if ([...plain].length < 6) count.short++;
  } else if (typeof m.passHash === 'string' && /^[0-9a-f]{64}$/.test(m.passHash)) {
    hash = m.passHash;
    count.fromHash++;
  } else {
    count.noPassword++; skipped.push(u + '\tno password and no passHash in /members (cannot sign in by password today either)'); continue;
  }
  users.push({
    localId: u,
    email: u + SUF,
    emailVerified: false,
    passwordHash: Buffer.from(hash, 'hex').toString('base64'),
    salt: Buffer.from('matix:' + u + ':', 'utf8').toString('base64'),
  });
  linkUpdate['authLinks/' + u] = u;
  count.moved++;
}

fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
const write = (f, data) => fs.writeFileSync(path.join(outDir, f), data, { mode: 0o600 });
write('auth-users.json', JSON.stringify({ users }, null, 1));
write('db-links.json', JSON.stringify(linkUpdate, null, 1));
write('strip-passwords.json', JSON.stringify(strip, null, 1));
write('skipped.txt', skipped.join('\n') + (skipped.length ? '\n' : ''));

console.log('members in export          ', Object.keys(members).length);
console.log('to import into Auth        ', count.moved);
console.log('  hash made from plain pw  ', count.fromPlain, `(of these, ${count.staleHashFixed} had an older passHash, ${count.short} are under 6 characters)`);
console.log('  existing passHash used   ', count.fromHash);
console.log('left alone (1.2.6 sign-up) ', count.signedUpIn126);
console.log('skipped, no password       ', count.noPassword);
console.log('skipped, odd username      ', count.badName);
console.log('plain passwords to strip   ', Object.keys(strip).length, '(stage 3 only)');
console.log('files written to', outDir);
