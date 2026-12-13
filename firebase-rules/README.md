# Database rules, one stage at a time (MAT-15 / MAT-22)

Nothing in this folder has been published. The plan, and why each stage exists, is in
[`../FIREBASE_LOCKDOWN_PLAN.md`](../FIREBASE_LOCKDOWN_PLAN.md).

| File | Publish when | Old apps (1.2.4 / 1.2.5) and website |
|---|---|---|
| `stage1-fence.json` | any time (today) | keep working exactly as now |
| `stage2-dual.json` | after the import (plan steps 3–5) | keep working while `/config/legacyOpen` is `true` |
| `stage3-locked.json` | after the stage-3 checklist in the plan | stop working (they get the "please update" screen) |

The ideas board has its own database in a separate Firebase project (`matix-the-math-club-views`), so it has its own
files, published in **that** project's console (plan section "The ideas board database", MAT-26):

| File | Publish when | Old apps (1.2.4 / 1.2.5) |
|---|---|---|
| `ideas-stage1-fence.json` | with stage 1 (plan step 1b) | keep working exactly as now |
| `ideas-stage2-readonly.json` | at the lock, after the last copy into the main `/ideas` (step 10b) | see the board, can't post or vote |
| `ideas-stage3-closed.json` | when old apps are gone (step 12) | — |

`../firebase-rules.json` is now a copy of `stage3-locked.json`. The old draft in it locked everybody out,
including 1.2.6 (see the plan, "What the old draft gets wrong").

## Changing the rules

Edit `build-rules.js` (or `build-ideas-rules.js` for the ideas database), then (this builds both):

```bash
node firebase-rules/build-rules.js
```

```bash
cp firebase-rules/stage3-locked.json firebase-rules.json
```

## Checking them on this machine (no live data)

`check-rules.js` runs 62 requests per stage (old app, members, owners, a banned member, someone trying to take
over an account, a new sign-up, Matix Present players) against the local Database Emulator, with made-up members.

```bash
npx firebase-tools setup:emulators:database
```

```bash
java -jar ~/.cache/firebase/emulators/firebase-database-emulator-v*.jar --port 9000
```

```bash
node firebase-rules/check-rules.js
```

It then checks the ideas database files: 22 requests per stage (the apps' own post, vote and delete, whole-branch writes,
wrong shapes) in a second emulator namespace.

Last run (Dec 13, 2026): all 62 rows as expected in all three stages, plus the stage-2 switch (`legacyOpen` = `false`) behaving like stage 3,
and all 22 ideas rows in all three ideas stages.

## Firebase Rules Simulator (Rules Playground) spot checks

The simulator reads the live data when a rule looks something up (`/authLinks`, `/roles`, `/bans`, `/config`), so:
- run the stage-2 and stage-3 rows **after** `db-links.json` from the import tool has been applied, and
- paste a stage into the editor and use **Rules Playground** without pressing Publish.

For a signed-in row, tick *Authenticated*, choose provider *Custom* and use this payload (change both `bob`s):

```json
{ "provider": "password", "uid": "bob", "token": { "email": "bob@users.matixthemathclub.com", "firebase": { "sign_in_provider": "password" } } }
```

Use a real member who was imported (their uid is their username) in place of `bob`, and a forever owner for the owner rows.
For the "take-over" rows use a uid that is not in `/authLinks`, for example `x9`.

### Stage 1 (fence)

| Type | Location | Auth | Expect |
|---|---|---|---|
| read | `/` | none | denied |
| write | `/members` (data `null`) | none | denied |
| write | `/spam` | none | denied |
| read | `/members` | none | allowed (old apps' member lists) |
| read | `/members/<someone>` | none | allowed (old apps' sign-in) |
| write | `/members/<someone>/sessionRev` | none | allowed |
| read | `/emailIndex` | none | denied |
| read | `/emailIndex/<any key>` | none | allowed |
| read | `/authCodes` and `/chats` | none | denied |
| write | `/config/legacyOpen` | none | denied |
| write | `/config/emailjs` | none | allowed |
| write | `/authLinks/<someone>` | none | denied |

### Stage 2 (dual), with `/config/legacyOpen` = `true`

Every stage-1 "allowed" row above is still allowed. In addition:

| Type | Location | Auth | Expect |
|---|---|---|---|
| read | `/members/bob` | bob | allowed |
| write | `/roles/bob` (data `"owner"`) | none | allowed (old owner tools; this is why stage 2 must stay short) |
| write | `/authLinks/<imported member>` | uid `x9` with that member's email | denied |
| write | `/config/legacyOpen` | bob (not an owner) | denied |
| write | `/config/legacyOpen` | a forever owner | allowed |

Then set `/config/legacyOpen` to `false` in the Data tab and run the stage-3 table against the stage-2 rules: it should match.
Set it back to `true` (that is the instant undo).

### Stage 3 (locked)

| Type | Location | Auth | Expect |
|---|---|---|---|
| read | `/members/bob` | none | denied |
| read | `/members/bob` | bob | allowed |
| read | `/members/<someone else>` | bob | denied |
| read | `/members` | bob | denied |
| read | `/members` | a forever owner | allowed |
| write | `/members/bob/password` (data `"x"`) | bob | denied (plain passwords are gone) |
| write | `/members/bob/passHash` (64 hex characters) | bob | allowed |
| write | `/roles/bob` (data `"owner"`) | bob | denied |
| write | `/bugs/x` | a banned member | denied |
| read | `/members/<imported member>` | uid `x9` with that member's email | denied |
| read | `/directory/<someone>` | none | allowed (is the name taken?) |
| read | `/config/minVersion` | none | allowed |
| read | `/arcade/top` and `/site` | none | allowed (website visitors) |
| write | `/mxlive/123456/players/p1` | none | allowed (students join with a PIN) |
| write | `/mxlive/123456/meta` | none | denied |
