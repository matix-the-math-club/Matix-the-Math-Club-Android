#!/usr/bin/env node
/* =====================================================================
   Rules for the IDEAS BOARD database (MAT-26), one file per stage.

     node firebase-rules/build-ideas-rules.js   → writes ideas-stage1-fence.json,
                                                  ideas-stage2-readonly.json, ideas-stage3-closed.json
     (node firebase-rules/build-rules.js runs this too)

   This is a SEPARATE Firebase project (matix-the-math-club-views), not the main database.
   Its rules can't look at the main database (/authLinks, /roles, /bans, /config/legacyOpen),
   and a sign-in token from the main project is not valid there. So these rules can't tell
   members apart: they can only fence the data and check its shape.
   The plan (FIREBASE_LOCKDOWN_PLAN.md, "The ideas board database") moves the board into the
   main database's /ideas in 1.2.6; this database then goes read-only, then closed.

   What the apps do here today (store 1.2.4, 1.2.5, and the current code), with no token:
     GET    /ideas                     the board, and the owner data screen
     POST   /ideas                     {text, by, at, votes: 1, voters: {}}
     PATCH  /ideas/<id>                {votes, voters: {<username>: true, ...}}
     DELETE /ideas/<id>                the poster or an owner (checked in the app only)

   Nothing here talks to Firebase. Publishing is done by hand, in the console of that project.
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const TEXT_MAX = 2000; /* the box has no limit; ideas are a sentence or two */
const NAME_MAX = 64;   /* usernames are at most 24 characters */

/* the shape of one idea; only checked on writes, so ideas already in the database are not touched */
const IDEA = {
  'text': { '.validate': `newData.isString() && newData.val().length > 0 && newData.val().length <= ${TEXT_MAX}` },
  'by': { '.validate': `newData.isString() && newData.val().length > 0 && newData.val().length <= ${NAME_MAX}` },
  'at': { '.validate': 'newData.isNumber()' },
  'votes': { '.validate': 'newData.isNumber() && newData.val() >= 0' },
  'voters': {
    '.validate': 'newData.hasChildren()',
    '$u': { '.validate': `newData.val() === true && $u.length <= ${NAME_MAX}` },
  },
  '$other': { '.validate': false },
};

function build(stage) {
  /* everything outside /ideas is closed in every stage: no reading the whole database, no new branches */
  const r = { '.read': false, '.write': false };
  if (stage === 1) {
    /* Stage 1 (fence): every app keeps working exactly as now. Anyone may still post, vote and
       delete one idea at a time (as today), but nobody can wipe or replace all of /ideas at once. */
    r.ideas = { '.read': true, '$id': Object.assign({ '.write': true }, IDEA) };
  } else if (stage === 2) {
    /* Stage 2 (read-only): the ideas have been copied into the main database's /ideas and 1.2.6+ use that.
       Old apps still see the board, but posting, voting and deleting fail quietly. */
    r.ideas = { '.read': true };
  }
  /* Stage 3 (closed): nothing is readable or writable. Only for after the main lock (plan step 10), when old apps
     are behind the update screen anyway. If one still opens the board it shows an empty list (1.2.5) or one blank
     idea made from the "Permission denied" answer (1.2.4); no error. */
  return { rules: r };
}

const files = { 1: 'ideas-stage1-fence.json', 2: 'ideas-stage2-readonly.json', 3: 'ideas-stage3-closed.json' };
function writeAll() {
  for (const s of [1, 2, 3]) {
    const json = JSON.stringify(build(s), null, 2) + '\n';
    fs.writeFileSync(path.join(__dirname, files[s]), json);
    console.log(files[s], (json.length / 1024).toFixed(1) + ' KB');
  }
}
if (require.main === module) writeAll();
module.exports = { build, files, writeAll, TEXT_MAX };
