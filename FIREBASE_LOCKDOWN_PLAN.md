# Locking the matix database without locking out old users (MAT-15, MAT-22)

Databases: `matix-1d538-default-rtdb` (main) and `matix-the-math-club-views-default-rtdb` (the ideas board,
a separate Firebase project: see [The ideas board database](#the-ideas-board-database-mat-26)). Everything here was done locally. Nothing was published, pushed,
or changed in Firebase, EmailJS or the stores, and the live database was never read.

## Status (Dec 12, 2026)

The safe part of the app code shipped as **1.2.5 (build 36)** on Android and Apple (no Firebase work until 2027).
With `MX_FB_API_KEY` empty it behaves like the previous build, with one fix: members whose password was
changed in store app 1.2.4 can sign in again. Left out until the stage-1 rules are live, because the live
rules are still open and anyone could set these values and block every user:
- the minimum-version screen (`/config/minVersion`)
- the `/config/legacyOpen` switch in the app
- the old-app notice in `arcade.js` (`/config/oldAppNotice`); the arcade stays at version 32

Below, "1.2.6" means the next app update, the one that gets the API key, these three pieces and the Auth steps.

## Status (Dec 20, 2026): 1.2.7 (43) has the key

ghadi turned on Email/Password in both Firebase projects and gave the Web API key. **1.2.7 (43)** (branch `release-1.2.7`,
also merged into 1.2.8 (44)) is plan step 4 under a new name:
- `MX_FB_API_KEY` is filled in (`js/matix-auth.js`). The token goes to the main database only, never to the old ideas
  board (another project would refuse it), and it also covers the ban and two-step checks during sign-in.
- `mxLoadConfig()` (app.html): `/config/legacyOpen`. Only exactly `false` counts as locked; missing or unreadable = old apps allowed.
  When it is `false`, the plain `password` field is no longer written. Sign-up and password changes read it first.
- Ideas: new ideas go to the main database's `/ideas`. The list shows the main `/ideas` and the old ideas board together,
  and votes or deletes go to wherever that idea is, so nothing is lost before or after step 3b.
- Website arcade 33: the old-app notice (`/config/oldAppNotice`) for 1.2.4 and 1.2.5 only.
- The minimum-version screen is the owner's switch in My User > App updates (`/site/update`, by build number), from 1.2.6 on.

**Before 1.2.7 (43) reaches people, run step 3 (the import).** Until a member is imported, the app asks members who
stay signed in to "type your password once" every day, and their typing only works through the old check.
Step 8 is done (website, Dec 20): `assets/matix-auth.js` on every page, a token on every database call (site, school,
Matix Present, arcade), Auth-first sign-in, Auth sign-up, and teacher/admin-made accounts through `mxAuth.createFor`,
whose records are written with the new account's own token (once locked, only the member or an owner writes `/members/<u>`).
Step 9 (Dec 21, 1.2.8 (44)): the reset service is in the website repo (`api/reset`, Vercel, see its `api/README.md`).
Forgot password (app, website, My User) and every "New password" button use it. It sets the Firebase Auth password and
`/members`, and signs every device out. "New password" for someone else: owners for anyone; teachers and school admins
only for accounts they made (`/members/<u>/madeBy`), because `/classes`, `/school_admins` and `/teacher_school` can be
written by any member. It works once the owner adds its settings on Vercel and the api.matixthemathclub.com address.
Before that step was done: Until it exists, once locked: "forgot password" and a
teacher setting a new password for a student only work through the owner.
The second Web API key (ideas project) is not needed by the code.

## In short

- **The full lockdown can't happen today without locking people out.** Two things have to exist first:
  every existing member needs a Firebase Auth account, and 1.2.6 has to be out. The draft in
  `firebase-rules.json` would also have locked out 1.2.6 itself (details below).
- **What you can safely publish today: `firebase-rules/stage1-fence.json`.** Nothing changes for any app or
  the website, but it closes the worst holes: nobody can read the whole database at `/.json`, wipe or
  replace a whole branch like `/members`, add junk branches, list every email key, code or chat, or set
  the new stage switches. It does **not** make member records private: old apps read them without a token,
  so nothing can until stage 3.
- **The idea that keeps everyone in:** import every member into Firebase Auth **once, from the owner's machine**,
  using the `passHash` the apps already store. Firebase Auth can take that hash exactly as it is
  (SHA256, salt `matix:<username>:` before the password, 1 round). So members never have to type
  anything to "move": not those who stay signed in, not those with short passwords.
- **Three stages:** fence (today) → dual (old and new apps both work, controlled by one switch,
  `/config/legacyOpen`) → locked. Old apps get an "update" screen through a channel they already
  have: they load the website's `arcade.js` at start.

## What the old draft gets wrong

I checked the draft against the local Database Emulator with made-up members:

| What | Result under the draft |
|---|---|
| Sign-in in **every** version, 1.2.6 included: the app reads `/members/<u>` to check the password *before* it has a token | denied, so "Wrong username or password" for everyone |
| Joining from an old app | denied |
| Member lists (home count, Users page, leaderboard, Friends, Points): they read the whole `/members` | denied for everyone, owners too (there is only a per-member rule) |
| Matix Present (`/mxlive`, `/mxhosts`, `/mxquiz`), `/schools`, `/teacher_school`, `/site`, `/site_prefs`, `/parents` | not in the draft, so denied |
| Someone creates the Auth account `carl@users.matixthemathclub.com` before Carl has one, then reads `/members/carl` | **allowed**: the draft trusts the email alone, and anyone can create an Auth account for a name that has none yet |

The last row also hides in the current 1.2.5/1.2.6 code: `mxAuth.link()` made the Auth account on first
sign-in, so as soon as the API key went in, anyone could claim any member's name first (the key ships in the app).

Other things I found on the way:
- **A 1.2.6 sign-in bug (fixed):** store app 1.2.4 changes and resets passwords by writing only the plain
  `password` and leaves the old `passHash`. 1.2.6 trusted `passHash` first, so such a member was locked out
  after updating.
- The website's `arcade.js` did not add the token to its database calls (the app's copy did). 1.2.6 loads
  the website copy whenever it is newer, so arcade saves would have failed once locked, and
  `tools/sync-arcade.sh` would have wiped the token code from the app copy on the next sync (fixed).
- The website and teacher pages still accepted 4-character passwords, and teacher-made student passwords
  were a word + 2 digits (`cat42`, 5 characters). So the short-password group was still growing (fixed: 6, and 3 digits).
- Forgot-password by code checks the code **on the device** and then writes the new password **while signed
  out**. With locked rules that can't work, and it can't be made safe without a small server step (see step 9).
- Kept-signed-in members skip the email check: `app.html` lets them in before `matix-account.js` loads.
  The new password check handles this. I left the email check as it was.
- `/config` is readable by every member and holds `geminiKey` (and the EmailJS keys). Tracked in **MAT-27**.
  No current code (apps 1.2.5+, website) reads it. Store app 1.2.4 reads it at start, keeps a copy on the
  device, and **writes that copy back** to `/config/geminiKey` when the database's copy is missing or different.
  So turn the key off in Google AI Studio first, then delete it from `/config` (it may come back, but dead).
  Without a working key, 1.2.4's Matix AI shows "No AI key yet" or an error in the chat; nothing crashes.
- `matix-stats.js` still sends `app_version '1.2.5'` from 1.2.6. I didn't touch it (PostHog), but it means
  PostHog can't tell you how many people are on 1.2.6. Use Play Console / App Store Connect for that.

## How the rules know who is who

`firebase-rules/build-rules.js` builds all three stages from the same pieces:

- A signed-in person counts as `<username>` only when their Auth email is `<username>@users.matixthemathclub.com`
  **and** `/authLinks/<username>` equals their Auth uid.
- `/authLinks/<u>` is written by the import tool for every existing member (uid = username), or by 1.2.6 at
  sign-up, and the rules allow that **only while `/members/<u>` doesn't exist yet**. So nobody can claim an
  existing member, even with a matching email.
- Forever owners (ghadi, yara, marwan) are owners in the rules too. An `owner` value in `/roles` counts only
  in stage 3, because in stage 2 old apps can still write `/roles` without a token.
- `/directory/<u>` is a new public list of names only (`joinedAt`, `testUser`), so member lists, and the
  "is this name taken?" check, keep working when `/members` becomes private.
- Stage 2's switch: anything an old app does without a token stays allowed while `/config/legacyOpen` is
  `true`. Set it to `false` and stage 2 behaves exactly like stage 3. Set it back to `true` to undo at once.
  Only the console or a forever owner can change it.

## The four groups

### 1. Store apps 1.2.4 and 1.2.5 (no token, read `/members` to check passwords, write the plain password)

**Breaks under the draft:** everything: sign-in, joining, every read and write.

| Option | Good | Bad |
|---|---|---|
| Per-node rules that keep old paths open for a while (**stage 2 with the `legacyOpen` switch**) | nobody is cut off; one switch to end it, and to undo | member records stay readable without a token until the switch goes off, so keep it short |
| Grace period by date in the rules (`now < …`) | ends by itself | ends even if you aren't ready; harder to undo than a switch |
| Forced update screen with a minimum version | clear to users | **1.2.4/1.2.5 have no such screen** and can't be changed |
| Update notice through `arcade.js` (they load the website's copy at start) | reaches 1.2.4/1.2.5 with no store update; tested on the real 1.2.4 code | only shows up if the website's arcade version is newer than theirs (it is now 33) |

**Pick:** stage 2 (switch) + the `arcade.js` notice: `soft` from the day 1.2.6 is out, `hard` on the day you lock.
1.2.6 and later have a real minimum-version screen (`/config/minVersion`) for next time.

### 2. Members who stay signed in and never type their password again

**Breaks under the draft:** their device has no Auth token, so once locked nothing loads for them, with no message.

| Option | Good | Bad |
|---|---|---|
| **Import their `passHash` into Auth once** (owner's machine) | their Auth account exists with their current password; they never have to "move" | the device still needs one token: see the next row |
| **"Type your password once" screen in 1.2.6** | one-time; afterwards they stay signed in as before | they have to remember the password (Forgot password: see step 9) |
| Silent move with no password | no typing | **not possible safely**: the device only stores the username, so anything that could log in silently could also log in as anyone |

**Pick:** both of the first two. In stage 2 the screen has a **Later** button (asked again the next day).
Once locked it can't be skipped, and it has **Forgot password?** and **Sign out**. Tested in a browser
against the local emulators.

### 3. Passwords under 6 characters

**Breaks under the draft:** Firebase Auth's sign-up refuses them (`WEAK_PASSWORD`), so with the old
`link()` these members could never get an Auth account.

| Option | Good | Bad |
|---|---|---|
| **Import their hash** (the 6-character minimum only applies when Auth sets a password, not at sign-in) | they keep their password and sign in normally | must be confirmed once in a test project (step 0) |
| **"Choose a longer password" screen in 1.2.6** after signing in with a short one | fixes it for good | needs them to sign in once |
| Force a reset for everyone short | simple | needs working email reset (step 9) for children who may not have an email |

**Pick:** import + the soft "choose a longer password" screen (with **Later**), and no new short passwords
anywhere (app, website, teacher pages). If step 0 shows Auth *does* refuse short imported passwords, these
members must change their password while stage 2 is on. The screen is already there for that; it would just need to lose its **Later** button.

### 4. Website users and teacher pages (no Firebase Auth yet)

**Breaks under the draft:** all of it: sign-in, owner tab, teacher and school pages, Matix Present for the
teacher. Signed-out visitors also lose arcade leaderboards and store buttons.

**Pick:** stage 2 keeps the website working unchanged. Before stage 3 the website needs the same Auth code
as the app (step 8). The stage-3 rules already keep what signed-out visitors and PIN-only students need:
`/arcade/top`, `/site`, `/siteContent`, `/config/minVersion`, and Matix Present players, answers and heartbeats.

## The ideas board database (MAT-26)

The Ideas page doesn't use the main database. `IDEAS_FB` in `app.html` points at
`matix-the-math-club-views-default-rtdb`, which belongs to a **separate Firebase project**. The website doesn't use it.

What the apps do there, all without a token:

| What | Where in `app.html` | Request |
|---|---|---|
| Show the board | `loadIdeas` | `GET /ideas` (the whole list) |
| Post an idea | `renderIdeas` | `POST /ideas` with `{text, by, at, votes: 1, voters: {}}` |
| Vote | `loadIdeas` | `PATCH /ideas/<id>` with `{votes, voters: {<username>: true}}` |
| Delete (shown to the poster and owners; checked in the app only) | `loadIdeas` | `DELETE /ideas/<id>` |
| Owner data screen | owner data load | `GET /ideas` |

Versions: store apps **1.2.4 and 1.2.5** and the current code all do exactly this. One more thing in 1.2.4 only:
Matix AI's `post_idea` tool wrote `{text, author, at, votes: 0}` to the **main** database's `/ideas`, which
the board never shows. That is why `ideas` is in the main rules' `CONTENT` list. Matix AI is gone from 1.2.5.

**Why the main plan's sign-in check can't just be copied:**
- Rules can only read their own database. The ideas rules can't see the main database's `/authLinks`,
  `/roles`, `/bans` or `/config/legacyOpen`, so they can't tell who is signed in as whom, who is an owner,
  or which stage the main database is in.
- A Firebase Auth token belongs to one project. A token from `matix-1d538` isn't valid in the ideas project
  unless that project also gets Auth (a second copy of every account) or a server makes tokens for it.
- **Watch out in 1.2.6:** `mxDbUrl` (`js/matix-auth.js`) adds the main project's token to *every*
  `firebaseio.com` address, the ideas database included. The ideas database will most likely refuse a token
  from another project, even with open rules, so with the API key in, 1.2.6's Ideas page would stop loading.
  Confirm this in step 0's test project. So the ideas move below has to ship in the same update as the key.

| Option | Good | Bad |
|---|---|---|
| **A. 1.2.6 moves the board into the main database's `/ideas`** and the old ideas are copied over; the ideas database goes read-only, then closed | one database, one set of rules (`/ideas` is already covered: members read and write, banned members can't); no second Auth; fixes the token problem above | old apps (ideas database) and 1.2.6 (main) see two boards while both are in use, until the copy is repeated; in the main rules any member can delete any idea (the app only offers it to the poster and owners), the same as other shared lists |
| B. Turn on Auth in the ideas project too | the board stays where it is | every member needs a second Auth account and a second import; two token refreshes; `mxDbUrl` needs to know which token goes where |
| C. A server (Firebase Function / Vercel) that checks the main token and writes ideas | real per-member checks | a server to write, run and pay for, for one small page |
| D. Stage 1 fence only, forever | no app work | anyone can still post, vote and delete any idea without the app |

**Pick: A.** The ideas database gets its own three rule files (`firebase-rules/build-ideas-rules.js`):

| File | Publish when | Old apps (1.2.4 / 1.2.5) |
|---|---|---|
| `ideas-stage1-fence.json` | any time (step 1b) | work exactly as now. Closes reading the whole database, new branches, and wiping or replacing all of `/ideas` at once. Each idea must have the shape the apps write: `text` a string of 1–2000 characters, `by` a string, `at` and `votes` numbers, `voters` a map of `true`, no other fields. Ideas already in the database aren't touched. |
| `ideas-stage2-readonly.json` | at the lock (step 10b), after the last copy | still see the board; posting, voting and deleting fail quietly |
| `ideas-stage3-closed.json` | when old apps are gone (step 12) | nothing (they're behind the update screen by then) |

`check-rules.js` checks all three against the local emulator: 22 rows per stage (the apps' real post, vote
and delete; whole-branch writes; wrong shapes; an old idea with an extra field can still be voted on).

## Rollout order

Timings assume Play and Apple review take a few days. "Old versions keep working" ends at step 10.

| Step | What | Who / where | Old apps |
|---|---|---|---|
| **0** | **Test the hash import in a throwaway Firebase project** (10 minutes): make a members JSON with 2 fake users (one 4-character password), run the import tool, `firebase auth:import … --project <test-project>`, then sign in with the REST `signInWithPassword` call. Confirms the hash format and that short passwords sign in. The Auth emulator can't check this: it ignores imported hash settings. | you | — |
| **1** | Back up the database (console → Export JSON). Publish **`stage1-fence.json`**. Smoke-test 1.2.4, 1.2.5, the website, a teacher page and Matix Present. | you, **today** | work |
| **1b** | **Ideas database** (project `matix-the-math-club-views`): look at its live rules (Realtime Database → Rules) and note them down, back it up (Data → ⋮ → Export JSON), then publish **`ideas-stage1-fence.json`** there. Smoke-test posting, voting and deleting an idea in 1.2.4 and 1.2.5. | you, with step 1 | work |
| **2** | Turn on the **Email/Password** provider in Firebase Auth (and nothing else, no anonymous). | you | work |
| **3** | Export the database again. Run `node tools/firebase-auth-import/import-members.js <export.json>`. Then `firebase auth:import auth-users.json --hash-algo=SHA256 --rounds=1 --hash-input-order=SALT_FIRST --project matix-1d538`, then `firebase database:update / db-links.json --project matix-1d538`. Check the counts it prints and `skipped.txt` (members with no password at all can't sign in today either). Delete the output folder afterwards. | you, **before any app has the API key** | work |
| **3b** | **Ideas copy:** look at the main database's `/ideas` first (stray ideas from 1.2.4's Matix AI, with `author` instead of `by`: delete them, or rename the field). Export the ideas database's `/ideas` and add it to the main database's `/ideas` (`firebase database:update /ideas ideas.json --project matix-1d538`; the keys are unique, so nothing is overwritten). | you, just before step 4 | work |
| **4** | Put the Web API key in `MX_FB_API_KEY` (`js/matix-auth.js`, both repos). Ship **1.2.6** (code 36) to production on Play and to the App Store. 1.2.6 must also read and write ideas in the main database's `/ideas` (drop `IDEAS_FB`), or its Ideas page breaks (see MAT-26). | you | work |
| **5** | Set `/config/legacyOpen = true`, then publish **`stage2-dual.json`**. (Order matters: without the switch, stage 2 is stage 3.) | you, any time after step 3 | work |
| **6** | Deploy the website changes. The arcade version is now 33, so old apps load the new `arcade.js`. Then set `/config/oldAppNotice = "soft"`. | you, when 1.2.6 is live in both stores | work, see "please update" once a day |
| **7** | Re-run step 3 every few days while stage 2 is on: it moves members who joined from an old app, and updates Auth for those who changed their password in an old app. It's safe to repeat (members who signed up in 1.2.6 are left alone). Also copy ideas posted from old apps since step 3b: only keys not yet in the main `/ideas` (a key already there would lose the votes 1.2.6 users gave it). | you | work |
| **8** | Website on Firebase Auth: load `matix-auth.js` on the site and route `req()` in `site.js`, `api()`/`watch()` in `matix-present.js` (EventSource needs `?auth=` too), and `matix-school.js` through it. Teacher-made accounts call `mxAuth.create` for each student (it signs up *as the student* over REST without signing the teacher out). | code, before stage 3 | — |
| **9** | Forgot-password and "new password for a student/teacher" need a small server step once locked: a Vercel function (the site already has a Vercel copy) or a Firebase Function that keeps codes server-side and sets the new password with the Admin SDK. Until it exists, the app tells signed-out members to ask the owner. | code + a server, before stage 3 (or accept owner-only resets for a while) | — |
| **10** | **Lock:** when 1.2.6+ is ≥ 90–95 % of active installs (Play Console / App Store Connect), at least **3–4 weeks** after step 4, and steps 8–9 are done: run step 3 once more, set `/config/oldAppNotice = "hard"` and `/config/minVersion = "1.2.6"`, check `/roles` has no unexpected `owner`, then set `/config/legacyOpen = false`. Watch for a day (undo = set it back to `true`). | you | stop (hard update screen) |
| **10b** | Copy the last new ideas (as in step 7), then publish **`ideas-stage2-readonly.json`** in the ideas project. | you, with step 10 | stopped already |
| **11** | Publish **`stage3-locked.json`**. Apply `strip-passwords.json` from the last import run (removes every plain `password`). In 1.2.7, set `MX_KEEP_PLAIN_PASSWORD` to plain `false` and remove the old-check fallback. | you | — |
| **12** | When 1.2.4 / 1.2.5 are no longer in use (Play Console / App Store Connect show no active installs): publish **`ideas-stage3-closed.json`**, keep the step-1b export, and later delete the ideas database. | you | — |

**Has to be in 1.2.6 (all done on the local branch):** Auth-first sign-in, `mxAuth.create` at sign-up,
`/directory`, the password-once and longer-password screens, the `minVersion` screen, the `legacyOpen` switch,
and the stale-hash fix. Without these, step 10 would lock out 1.2.6 users too.

**How long old versions keep working:** until step 10. My suggestion is 3–4 weeks after 1.2.6 is in both stores,
and longer if the share is still under 90 %. The rules side costs nothing to keep. The cost is that member
records stay readable without a token while the switch is on, so don't let it drift for months.

## Code changes on the local branches

All on `claude/kind-brahmagupta-fxjiao`, committed locally only. versionCode 36 / versionName 1.2.6 unchanged.

**Android `app/src/main/assets` (and the same files in Apple `Web/`, which still matches Android exactly):**

- `js/matix-auth.js`: `signIn()` (Auth first; tells *wrong / not moved yet* apart from *offline*),
  `create()` (sign-up + `/authLinks`; if the link is refused it deletes the Auth account again, so the name
  is never blocked), `hasSession()`. `link()` no longer creates Auth accounts for existing members.
  A refresh token that can never work again is dropped.
- `app.html`:
  - `MX_APP_VERSION`, `mxLoadConfig()`: reads `/config/legacyOpen` and `/config/minVersion`, and retries if offline.
  - `mxUpdateWall()`: the "please update" screen.
  - `MX_KEEP_PLAIN_PASSWORD` now follows the switch.
  - `fbGet`/`fbPut`/`fbPatch`/`fbPost` give `null` when the rules refuse, instead of
    `{error:"Permission denied"}` (which showed as a member called "error").
  - `fbMembers()` reads `/directory` (plus `/members` while old apps are allowed). All 7 member-list reads use it, plus 1 in `matix-social.js`.
  - `doSignIn` tries Auth first. `doJoin` uses `mxNameTaken` + `mxAuth.create` + `/directory`.
  - Stale-hash fix in `mxPassCheck`.
- `js/matix-account.js`:
  - Email sign-up does the same as `doJoin`.
  - Clear message when a reset is refused once locked.
  - The **Type your password once** and **Choose a longer password** screens, which also run for members kept signed in.
- `js/matix-games.js`, `arcade/version.json`: synced from the website (arcade 33).

**Website (`Gha15.github.io`):**
- `assets/arcade.js`: token on database calls, and the old-app notice (`/config/oldAppNotice`: `soft` / `hard` / off). Version 33.
- `assets/site.js`, `assets/matix-school.js`, `assets/i18n.js`: new passwords at least 6 characters; teacher-made passwords are a word + 3 digits. French texts updated.

**New tools (Android repo):**
- `firebase-rules/build-rules.js`, `stage1-fence.json`, `stage2-dual.json`, `stage3-locked.json`, `check-rules.js`, `README.md`. `firebase-rules.json` is now the stage-3 output.
- `tools/firebase-auth-import/import-members.js`: works from your own export file only and prints counts only.
  It writes `auth-users.json`, `db-links.json`, `strip-passwords.json` and `skipped.txt`, readable by you only.

## What was checked, and what wasn't

- Rules: 62 cases × 3 stages against the local Database Emulator, plus the switch. All as expected.
- 1.2.6 in Chromium against the local Auth and Database emulators (fake members, a fake API key in a scratch
  copy only), 12 cases, all passed:
  - stage 2: imported member signs in with Auth; a member not moved yet signs in the old way; wrong password refused;
    4-character password works, then gets the longer-password screen; new sign-up writes the Auth account,
    `/authLinks`, `/members` and `/directory`; joining a taken name leaves no Auth account behind;
    kept-signed-in member gets the password-once screen with **Later**, and typing the password stores the token
  - stage 3: a member who was never moved can't sign in; an imported member can; the password-once screen has no **Later**
  - `minVersion` 1.2.7 shows the update screen
- The real 1.2.4 code (from its git tag) shows the new `arcade.js` notice in `hard` and `soft`, and nothing when it's off.
- Import tool: on fake members, the hashes it writes check out under Firebase's SALT_FIRST rule and match the
  app's `mxPassHash`. A changed-in-1.2.4 password wins over the stale hash.
- **Not checked:** a real Firebase Auth import (step 0), a real device build, the website after step 8, and the server step (step 9, not written).

## Risks to keep in mind

- **Two-step sign-in (MAT-33) is only as strong as the open database.** Until stage 3, anyone who knows how to write to
  the database can remove `/members/<u>/twoFactor` (or read and replace `/authCodes/<u>`), the same reason as MAT-15 and
  MAT-20. Store apps 1.2.4 and 1.2.5 don't know about it and sign in with the password alone. It guards the website and
  1.2.6+ only. The check also runs on the member's own device, so even in stage 3 a Firebase Auth token is given for the
  password alone: to make the code a real second lock, the server step (step 9) has to check it.
- The authenticator key (`twoFactor/totp/s`) is scrambled, not encrypted: the app has to read it to check a code. While the
  database is open, someone who reads it and knows the scrambling can make codes. The server step fixes this too.
- `/emailAccounts` (several accounts on one email) must be in the rules that get published, or sign-in by email finds only
  the first account. In stage 3 a signed-out device cannot check passwords in `/members`, so sign-in by a shared email
  needs each name tried with Firebase Auth, or the username.
- `twoFactor` is in the staged rules (shape check only). A wrong or missing code never touches the password.
- During stage 2, old apps can still change anyone's `/members` record and `/roles` without a token, as today.
  Re-importing (step 7) copies whatever password is in `/members` into Auth, so a password someone tampered with
  during stage 2 would carry over. Keep stage 2 short, and look at how many changed passwords each re-run reports.
- Deleting an account in the owner tools doesn't delete its Firebase Auth account. Delete it in the console
  too, or the name can't be used again.
- Don't delete `/config/legacyOpen` to lock: set it to `false`. If it's missing, 1.2.6 thinks it's still stage 1 and keeps writing the plain password, which stage 3 refuses.
