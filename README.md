# Automation Lab

Automation Lab is a space-themed mentoring game for QA engineers learning test automation. Learners pilot ships, solve JavaScript challenges and practice Git and Playwright in simulations. Captains review progress, assign expeditions and respond to requests for help.

## Getting started

Open [index.html](./index.html) in a modern browser to play locally. No build or server is required. Cloud features require HTTPS and a configured Supabase project. To run the course tests with Node.js 24:

```sh
node --test course.test.cjs
```

Use **Start · JS Foundations** on the map for the guided JavaScript course. A personal assignment takes priority for a new pilot. **Continue** remembers the next unfinished mission across worlds for guided routes and personal assignments. To keep a team mission linked to its project, resume it from the team card or orbit.

Use the navigation bar to switch between **Map** (worlds and routes), **Course** (JavaScript, Git, Playwright and Bug radar), **Progress** (skills and achievements), **Hangar** (ship and wallet), **Flight log** (personal feedback and teams) and **Captain** (mentoring dashboard).

On the map, choose **Route** to explore other sequences. **Review AI code** takes you to **Bug radar**, where you find the smallest set of inputs that distinguishes every broken implementation from the reference. Compare the results with your predictions and explain to your captain which defects your tests might still miss.

## JS Core learning path

The goal is to prepare QA engineers to reason about JavaScript before automating tests. The [JavaScript language tutorial](https://javascript.info/js) is the topic reference. The course uses original QA scenarios rather than treating article completion as evidence of mastery.

**Available now:** open **Course → JavaScript Core**. The next planet appears first. Expand any of the four stages to see its progress, prerequisites and individual missions. The guided path contains 104 missions across 25 planets. Each planet ends with a 3/3 checkpoint. Completing a stage offers the next one immediately, including after a reload.

#### 1. JS Foundations · 38 missions

**Current rollout:** only the first five planets (21 missions) are playable. Other missions, including standalone tracks, are marked **Coming soon**. Existing stars, reports and drafts stay in the catalog. Repair the hull on Ember, rescue a miner on Prism, build an engine on Forge, break the blockade around Haven and restore the emergency relay on the silent moon. Select the relic next to the robot’s message to scan the terrain; select it again to return to the story. **Execute line** runs a prefix of the current assignment lines in the sandbox on the selected example.

**Test cases → Test flight** runs just the selected example without grading. **Run tests** checks the whole mission. Pilots with a previously earned planet star can replay its boss after solving the last repair, without changing assessment scores.

1. **Memory → Value types:** trace assignments, swap parcel IDs and convert form fields to numbers.
2. **Arithmetic → Comparisons → Boolean logic:** calculate discounts, probe boundaries, test flag combinations and distinguish a missing price from zero.
3. **Decisions → Loops → Functions:** prioritize overlapping refund rules, count retries, skip quarantined parcels and write reusable helpers with local state.
4. **Checkout:** design tests for two shipping regressions and implement `checkout(amount, vip)`. Negative amounts return `null`. VIPs pay 85% of the subtotal, rounded to the nearest cent (half up). Shipping costs $10 below $100 after rounding and is free otherwise. Compare VIP orders of $117.64 and $117.65, then explain the difference in the flight log.

Early tasks supply the function wrapper; later tasks require complete functions. The sandbox runs visible examples and a generated case, except where all eight boolean combinations are already covered. The checkout project generates inputs near the standard and VIP shipping thresholds.

Open **Worked example** in a Foundations mission to compare inputs, step forward or backward through an example and inspect changed values (Δ). These are teaching models, not a debugger for arbitrary code. The same controls illustrate shared references in Order records and microtasks versus timers in Promise queue. Reading a walkthrough does not count as requesting a hint.

Each Foundations walkthrough includes **Independent practice**. Write a solution from scratch in a separate sandboxed scratchpad. One example is shown before execution; the first failing case is revealed afterward. Cases are hidden in the UI, not secret on the client. These optional drills do not change scores, overwrite mission drafts or save scratchpad code.

#### 2. Working with data · 15 missions

Copy nested records without mutating fixtures, clean numeric text, transform arrays and reconcile paid line items. Deduplicate timestamped events with sets and compare instants across time zones. The receipt project accepts syntactically valid JSON and checks shape, safe integers and the computed total. Malformed JSON is covered in stage 3.

#### 3. Advanced JavaScript · 15 missions

Build independent counters with closures, trace prototypes and `this`, implement a page class and distinguish syntax errors from bad data. Predict microtask order, preserve partial results with promises and implement a bounded asynchronous retry. The harness checks both the final status and the number of calls.

#### 4. Automation engineering · 36 missions

Read Node.js package scripts and module imports, practice Git, review TypeScript narrowing and implement runtime guards in JavaScript. Check HTTP status, response data and body reads separately. Practice Playwright locators, waits and assertions. Finally, write a regression suite that accepts two correct shipping implementations and catches five faulty ones, then decide whether to ship, review or block a release.

Git and Playwright reuse the original practice tracks, so previous completions count. Their independent entry points remain available. Tool commands, TypeScript snippets, API responses and CI runs are instructional simulations, not live infrastructure or a TypeScript compiler. Learner JavaScript runs in the isolated worker. The 94-topic reference index, optional specialist exercises, saved stars and captain assignments remain available. Personal stages do not change the server's rewarded expedition catalog.

### Adaptive practice and spaced review

**Progress** recommends up to three guided-course topics. A failed review takes priority, then unfinished work with mistakes or hints, first passes with hints and other earlier mistakes. A successful review clears that planet's recommendation. For completed Foundations exercises the recommendation opens the independent scratchpad.

The first successful attempt records whether the learner opened **Hint** before passing. Replays do not change this label. Progress counts only known first passes, not historical completions with missing evidence. This is not a measure of outside assistance. The label is included in shared personal reports; private review scores and dates are not.

Completing a guided planet schedules a three-question review. **Map** shows a reminder when reviews are due. **Progress** lists upcoming dates. Gaps of 1, 2, 4 and 7 days give days 1, 3, 7 and 14 when answered on time. A late answer starts the next gap from submission; a score below 3/3 restarts the cycle after 24 hours. Legacy stars without a known completion date are excluded. Review attempts never replace captain assessments or issue stars.

### Education roadmap (priority)

1. **Cohort validation:** observe learners completing the four projects and refine explanations where progress stalls.
2. **Automation engineering:** start with the [Playwright practice template](./playwright-practice/README.md). Learners submit a PR against a working shop and four independently broken builds. CI only scores detected regressions after the healthy baseline passes. A TypeScript compiler and local API remain future work.
3. **Mastery and mentoring:** validate practice recommendations with learners and extend captain analytics beyond first-pass hint usage.

### Gameplay backlog (deferred)

The features documented under the captain, fleet, wallet and orbit sections below already exist. The following extensions are plans, not release commitments. Resume them after the core learning path is validated with a cohort.

- **Economy:** review QC earnings and prices using cohort data, add cosmetic unlocks for demonstrated skills and keep payouts idempotent across projects. Credits must never bypass exercises or assessments.
- **Multiplayer:** introduce paired debugging, rotating reviewer roles and team incidents with individual submissions. Keep participation optional and private notes outside shared channels.
- **Ships and exploration:** expand hulls, modular visual upgrades, planet environments and optional discovery missions tied to concepts already introduced.
- **Events and cooperation:** add seasonal investigations, shared station projects and cooperative challenges where each pilot contributes a test case or explains a defect. Reward collaboration rather than speed or repeated guessing.

## Local verification

### Isolated Supabase development

Opening a file, preview URL or localhost is offline by default. Only the production Pages origin **and** `/automation-lab/` path select the hosted project. For an isolated database use Docker, the Supabase CLI v2 and a checkout with symlinks enabled. From the repository root:

```sh
supabase start
supabase db reset --local
supabase status
python3 -m http.server 8000 --bind 127.0.0.1
```

`reset --local` destroys **local** data and replays [the ordered migrations](./supabase/migrations) (links to the canonical SQL files). Use synthetic accounts only. For subsequent changes, use `supabase migration new <name>` and `supabase migration up --local`. Never link the development stack to production, use `db push` for local work or copy production data. Do not replay the baseline against an existing database with manually applied migrations; reconcile its migration history separately first.

For local sign-in, create a separate development GitHub OAuth app with callback `http://127.0.0.1:54321/auth/v1/callback`. Export `LOCAL_GITHUB_CLIENT_ID` and `LOCAL_GITHUB_CLIENT_SECRET` in the shell, enable `[auth.external.github]` in [config.toml](./supabase/config.toml) locally and restart the stack. Never put secrets in the static site directory or commit them. Open `http://127.0.0.1:8000/` in a dedicated browser profile. In its developer console, substitute **only the local publishable key** from `supabase status`:

```js
localStorage.setItem("qa-evolution:local-publishable-key", "sb_publishable_…");
location.reload();
```

This opts into `http://127.0.0.1:54321` only. Check the browser Network tab for loopback API requests. To disable, remove the key and reload. Stop the server with Ctrl+C and run `supabase stop`.

### Automated tests

For the optional database integration tests, install PGlite and an IndexedDB test implementation outside the repository. These tests run all migrations in memory without contacting Supabase or using account credentials:

```sh
db_tools=$(mktemp -d)
npm install --prefix "$db_tools" @electric-sql/pglite@0.6.4 fake-indexeddb@6
NODE_PATH="$db_tools/node_modules" QA_DB_TESTS=1 node --test course.test.cjs
```

For a concurrent database test on macOS or Linux, use Node.js 24 as a non-root user. This starts an isolated PostgreSQL 17 cluster on a private Unix socket, applies the migrations and stops the cluster after the test. It does not use an existing database URL. Run from the repository root:

```sh
load_tools=$(mktemp -d)
npm install --prefix "$load_tools" embedded-postgres@17.12.0-beta.19
NODE_PATH="$load_tools/node_modules" QA_LOAD_TESTS=1 node --test course.test.cjs
```

The workload uses 500 synthetic learners with progress in all missions, 20 concurrent learner connections, two captain connections and 200 heartbeats. It reports throughput and p95 latency, checks project messages and signals, and races two expedition confirmations and two purchases. Both database suites simulate Supabase authentication. Local database timings exclude HTTP, OAuth, Realtime and hosting overhead.

## Private profiles and recovery

Sign in with GitHub to save your flight log, completed missions, checks, notes, passing solutions, editor drafts, language, navigation and ship preferences privately in Supabase. Sign in on another device to continue with the same pilot. Wait for **Private profile synced** before switching devices. Captain access is separate and optional. Wallets, equipment, team memberships and language permissions remain server-controlled.

**Guests and upgrades:** guest progress stays in this browser on this origin. Open the hosted site before starting if you plan to sign in later. On first use, IndexedDB reads existing browser saves. For an empty account without a previous report or enrolled pilot, you can consent to copy your guest work to a new private pilot. The guest copy remains on this device. Existing accounts can start from their own shared report or, if none exists, their most recently updated team metrics. These sources cannot recover previously unshared notes or drafts.

**Offline edits:** IndexedDB holds an account-specific cache and pending snapshot. An open session retries on reconnect, when returning to the tab and periodically. First sign-in and loading the site or authentication SDK may require a connection. If the private profile cannot be read and no synced cache exists, reconnect and retry. Do not clear browser data with pending changes. Small localStorage entries still hold device-specific consent, read markers and team retry state. Crew reports and replies are cached separately, never included in your private snapshot.

**Concurrent edits:** use one tab per account. The map checks for newer versions when idle. A stale upload cannot overwrite another device automatically. Compare completion counts and activity dates and choose which entire version to keep; this does not merge drafts.

**Cloud limits and recovery:** new or changed snapshots are limited to 1 MiB of UTF-8 JSONB text. Existing larger saves remain readable. If sync stops, keep this browser's data, copy important drafts elsewhere and shorten drafts or notes before retrying. The server keeps the current revision and samples previous versions in `qa_profile_history` at least ten minutes apart. On each changed save it retains up to five checkpoints from today plus one per previous UTC day with checkpoints, pruning days older than seven days. This short history is not a substitute for database backups. Configure provider backups and test restores before production use.

Profile separation prevents accidental mixing in the app. It does not encrypt browser storage or protect against other people with access to the same browser profile. Use separate OS or browser profiles on shared devices.

## Languages

English is the default. Use the selector in the upper-right corner to switch languages immediately. The page reloads and returns to the current section or restarts the current mission. Review drafts survive a language change in the same tab. Code, test data, notes and messages are not translated. The course translations are machine-generated and partially edited by hand.

English is the source language. Calls to `tr("English text")` use [translations.js](./translations.js), which maps each string to `[Ukrainian, Russian]`. Missing translations fall back to English. English and Ukrainian are available offline.

The English editorial pass covers the legacy robot, sandbox, communications, JavaScript workshops, Git, Playwright simulator and Bug radar lessons, including locked worlds. Use **working tree**, **index (staging area)** and **commit** for Git; **string**, **array**, **callback**, **promise** and **class declaration** for JavaScript; and **assertion**, **pass** and **fail** for tests. Update the source key alongside each wording change. The marker test catches known mistranslations, not every awkward phrase. The Ukrainian and Russian text still needs a separate editorial review.

### Russian language access

Apply [russian-access.sql](./russian-access.sql) once after the base schema. Do not rerun the base schema on an existing project.

1. The GitHub owner, `maksim-parcheuski`, opens **Captain’s dashboard → Access**. The list includes learners who shared reports with the owner and accounts that already have access. Search by GitHub username, call sign or account ID.
2. Names come from reports. Verify the Supabase account ID, then select **Grant access** or **Revoke access**. For someone without a report, use **Add by account ID**. The learner signs in with GitHub and selects **Account and ID → Copy my ID** in the flight log. A report ID or GitHub username will not work.
3. The language menu refreshes every 30 seconds in an active tab or when the page reloads. The owner always has access. Other users can only see their own permission and cannot edit the list.

This controls the interface, not the confidentiality of the content. The source and translations are public. A language grant does not grant access to reports.

## Knowledge checks

Learners must score **3/3** to earn a star in **Loop**, at the end of **First flight** and at the end of each world. In an ordinary mission, a wrong choice shows a hint about that mission and lets the learner retry without an extra exam. Resetting or reloading does not erase mistakes. Experimenting with code and debugging do not count as guessing.

On the live planets, each boss has three shields. Repair JavaScript to break them in sequence. A failed trial ends that attempt; retry with new data and a different map. The same battles replace numeric quizzes for spaced reviews and captain requests on these planets. The flight log and shared report retain the first and latest assessment scores, attempt count and number of incorrect choices.

First flight checks explain incorrect answers using the same robot movements, doubling machine and shield threshold as the lessons. The doubling machine accepts negative answers: include the minus sign.

To request a check, select a learner and mission, enable **Request a world knowledge check** and send the review. For a completed mission, the learner opens the check from the flight log without losing the star. For a new mission, the check follows the solution. The captain can request another check after a perfect score. Grading runs in the browser and is intended for learning, not formal certification.

## Captain’s dashboard

The command deck shows crew size, completed missions and unanswered SOS requests. **Crew** lists up to 12 learners per page. Search all pages by call sign, GitHub username or pilot ID, optionally limiting results to learners with open SOS requests. Filtering the list keeps the current review open.

**Crew map** shows progress by world for the group or a single learner. The arrow marks the last activity in a report, not live presence. Select a planet, then a learner to review. SOS requests from that world take priority.

**SOS** lists open requests, including those with saved replies. **Next unanswered SOS →** opens the oldest other request without a saved comment for the current version of the question. Saving and sending are separate states. The learner closes the request.

### Mentoring

1. **Learner:** Open **Flight log → Overview** for the next mission (captain assignments first), feedback and open personal SOS requests. **Captain’s feedback** contains all comments, assignments and requested checks. **History** lists attempts, notes and saved solutions. Use **Account** for your call sign, sign-in and report sharing. Use **SOS · Ask for help** in a mission, describe the problem and send the report to your captain. **Close SOS** keeps the note. **Load saved solution** opens a previous passing solution without running it or replacing an edited draft without confirmation.
2. **Captain:** Choose a learner and mission in **Captain’s dashboard**. Add a mission or use **Assign entire route** to add unfinished, unassigned missions. Drafts survive switching learners and panels but not a normal reload. Save before switching accounts. Use **Understood** and **Confirmed** after discussion. To remove a review, clear the assignment and comment, select **Pending review** and save.
3. **Captain:** Choose **Save and send to learner**. Feedback follows the pilot ID, not the call sign.

Client-generated statistics cannot prove that learners solved tasks independently. Use hints and repeated attempts as starting points for discussion, not penalties. Keep real work data, tokens and personal information out of solutions and notes.

## Fleet and project teams

**Flight log → Crew** groups pilots who share reports with the same personal captain, including one-time reports. Cards are private by default. **Share my card** shows your call sign, ship, rank, course stage, achievement count and online status to this group. **Hide my card** removes it. Visible tabs send presence every 30 seconds; after one minute without an update a card appears offline. Refresh the crew list to see changes.

In the captain dashboard, select a pilot and choose **Hide call sign from crew**. The personal crew directory returns no name for that pilot and displays **Pilot** after refresh. The captain still sees the report name. The setting survives renaming and rejoining until the captain selects **Show call sign to crew**. It does not affect separate project teams or their orbits.

Choose **Remove from crew** to delete the shared report, reply, crew card and this browser’s copy. This does not delete private progress, revoke a project membership or prevent a pilot from sharing again. **Delete the local copy** alone does not disconnect a pilot.

Personal mentoring and project teams are separate. A learner can belong to multiple teams, each with its own captain. Search by project name and open a team to load its roster and project messages. Captains can filter a roster by call sign or account ID. Expand a pilot to review progress or assign a contract.

1. Only the commander (the GitHub owner configured in [russian-access.sql](./russian-access.sql)) can create projects and change captains. Open **Captain’s dashboard → Fleet → Create team**. Use the captain's account ID from **Account and ID**, not the pilot ID. A new captain inherits the project's history.
2. The commander or project captain invites learners by account ID and assigns one active route to everyone. Learners accept invitations or leave teams under **Flight log → My teams**. Select **Refresh teams** to see changes.
3. Each learner must complete the entire route. Previously completed missions count. Progress across all worlds is shared on joining, on mission completion and on manual sync. Failed team updates retry when the connection returns or the tab becomes active, and during the 30-second refresh cycle. Only the original account and pilot can retry a pending update. The commander can see learning statistics across teams.
4. For a project note or SOS, choose the project and mission in **My teams**. Starting a team route adds an **SOS · project name** shortcut to the lesson. Only the learner and the current project captain can read that conversation. Removing a membership deletes its project messages and progress snapshot, not the personal flight log. Personal SOS requests still go to the personal mentor.
5. Project message drafts stay in memory while the panel is open, including when switching missions or refreshing teams. If someone updates the conversation before you send, refresh and compare the new message with your draft. Closing the panel or reloading the page discards unsent text.

### Hangar, Quantum Credits and team stations

Choose a rocket, flying saucer, shuttle or freighter for free. Model and color are independent and saved in the browser. Complete missions to unlock more colors without spending stars. Changing models keeps equipped modules.

Signed-in pilots receive **100 QC** when they first open their wallet. Under **Fleet → team → learner → All learning progress**, the project captain can confirm a completed mission. This awards **50 QC** to the learner and **1 energy** to the station, once per account and mission across all projects. Captains should review the work themselves because the completion data comes from the browser.

Buy, equip and remove modules in the hangar. Removing a module does not refund QC; re-equipping it is free. The wallet, transaction history and purchased modules belong to the account. Reopen the hangar to refresh the balance. Refresh teams to see the station grow from a dock to solar arrays at 3 energy, a research lab at 8 and an orbital city at 16.

### Team orbit and expeditions

In **Fleet**, assign **JS Foundations · 21** to the team. This expedition ends at *Boarding pass*; the personal course can continue as more planets are released. Apply [routes.sql](./routes.sql) after [operations.sql](./operations.sql) to enable it and refresh existing completions. Older routes and payouts stay intact.

Star counters, practice topics and achievements count only released missions. Polaris unlocks at 21 stars. Older saves and reports remain available, and wallet history is unchanged.

Joining orbit is optional. Teammates see your call sign, rank, role, ship and the world of your active mission for that project. Outside that project, your location is **Dock**. The active tab refreshes presence every 20 seconds. A pilot disappears after a minute without a heartbeat. Supabase Realtime streams team events, not reports or private messages.

Open a pilot's profile to wave, offer help or say thanks. Signals are visible to the team and share a five-second cooldown per sender and team. Captains can assign a specialty and an individual contract. Learners can start a contract from orbit. Captain confirmation earns an extra **25 QC** and posts a team event. Ranks advance after 1, 5, 15 and 40 confirmed missions.

The expedition progress bar counts learners who finished the entire route, not missions pooled across learners. Pending invitations and the current captain do not count. The team sees totals, not individual reports. Once everyone finishes, the captain reviews the work in **Fleet** and selects **Confirm expedition** in orbit. The server checks the current route and progress, then awards **200 QC per account and route**, even if the pilot completes it with several teams. The team event does not list recipients or amounts. Each pilot can see the payment in their hangar history.

### Seasonal raids

Once per calendar month (UTC), the captain can launch **Null Voyager**. Learners break three shields together. A wrong answer starts a 30-second cooldown. If the team has multiple enrolled learners, at least two must land successful hits. A pilot who breaks both opening shields must hand the last one to another learner. Victory adds **3 energy** to the station. Contributors earn the Nova crest and **100 QC** at most once per account per month across all teams.

## Hosting and setup

### GitHub Pages

Site: <https://maksim-parcheuski.github.io/automation-lab/>. In **Settings → Pages → Source**, select **GitHub Actions**. The [workflow](./.github/workflows/pages.yml) checks pull requests and gates deployment from `main` on unit, database and Playwright tests. Branch deployment bypasses these checks and must be disabled. Only local site assets are published.

For local browser checks, install `playwright@1.56.1` into the same temporary prefix as the DB tools, then run `BROWSER_CHANNEL=chrome NODE_PATH="$db_tools/node_modules" node --test browser.test.cjs` with Chrome installed. Requests are intercepted locally, including the stalled SDK test. For cloud use, choose a dedicated trusted origin: applications on different paths of the same origin share `localStorage`.

Mission URLs use `#mission=memory-trace` and respect prerequisites and release gates. Back and Forward restore the previous mission or section. If the Supabase SDK takes more than four seconds to load, startup continues as a guest. A stale tab blocks play until reloaded; copy any unsaved edits before reloading.

**Captain → Crew map** includes a per-mission table for the selected reports. Started counts pilots with attempts, hints, a pass, a note or SOS. Average attempts and hint percentages use those pilots as the denominator; a dash means no activity.

### Supabase and GitHub OAuth

The main site uses the existing Supabase project. Opening the app over `file:` always uses local mode. For your own deployment, replace the public configuration in [cloud.js](./cloud.js) or leave both values empty to disable cloud features and SDK loading.

For a new project, use the Supabase CLI with the [ordered migrations](./supabase/migrations). For an existing project with a manually installed baseline, reconcile its migration history and review `supabase db push --dry-run` before applying only missing migrations. Never reset a hosted database.

1. [supabase.sql](./supabase.sql) — personal reports and replies. Anonymous access is blocked. Learners can upload and delete their own reports. The selected captain can also read the report and is the only person who can write a reply.
2. [russian-access.sql](./russian-access.sql) — language grants and owner verification.
3. [fleet.sql](./fleet.sql) — teams, membership, project progress and notes.
4. [economy.sql](./economy.sql) — wallet, equipment, mission awards and station energy.
5. [operations.sql](./operations.sql) — team presence, events, contracts, expeditions and raids. PostgreSQL computes completed routes when progress changes. Keep the route catalog in `qa_completed_routes` aligned with the client. If a later migration changes the function, recompute the stored column for existing members as part of that migration.
6. [profiles.sql](./profiles.sql) — owner-only private saves and revision history. The write RPC checks the authenticated account and expected revision. Apply before deploying this client.
7. [crew.sql](./crew.sql) — opt-in personal crew cards and captain removal. Apply before deploying this client.
8. [routes.sql](./routes.sql) — expedition catalog and completion updates.
9. [sos-attachments.sql](./sos-attachments.sql) — optional SOS attachments.
10. [retention.sql](./retention.sql) — private profile quota, history sampling and team signal cooldown.

Configure the [GitHub provider](https://supabase.com/docs/guides/auth/social-login/auth-github). Use the callback URL supplied by Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`) in the GitHub OAuth app. Store the client ID and client secret in Supabase, **not in the repository**.

In **Authentication → URL Configuration**, set **Site URL** and **Redirect URLs** to the exact site URL including the project path and trailing `/`. If users open `index.html` directly over HTTPS, add that URL too. Set your exact origin, path, project URL and publishable key in `cloudSettings` in [cloud.js](./cloud.js), then publish the site. Use only the public `sb_publishable_…` key, never a secret or `service_role` key.

### Multi-account staging check

Use a dedicated test project, not the production database. In separate browser profiles, sign in through GitHub as the commander/captain and two test learners. Use synthetic reports only.

1. Create a test team, invite both accounts, assign **First flight** and verify that pending invitations do not count. Accept both invitations and check the roster in the captain's dashboard.
2. Join orbit from both learners. Send a wave. Verify the receiving browser gets the event through Realtime before its next heartbeat, not just through polling. Check that a project SOS is visible to the captain but not the other learner.
3. Complete the route as one learner and check that confirmation is unavailable until the second finishes. Confirm from two captain tabs and verify exactly one 200 QC entry per learner.
4. Launch a raid and pass the final turn to the other learner. Check wallet rewards and station energy. Remove a test member, refresh and verify they can no longer open the project.
5. Sign out, switch accounts in the same browser, and check that notes, feedback, drafts and crew data do not follow the previous account.

### Personal invitations and sync

1. The captain signs in with GitHub and selects **Copy invitation link**. The learner opens the link, signs in and verifies the captain's ID with the mentor. No manual ID entry is needed. Send a one-time report or enable autosave on this device.
2. Cloud reports include the GitHub username for display and avatar lookup, call sign, progress, SOS requests and notes. Automatic reports include code only in explicitly attached [SOS snapshots](./SOS.md) for the chosen captain. Manual uploads can also include saved solutions. They capture the report when you confirm and wait for any in-flight autosave. The next edit with autosave enabled replaces the report without those solutions. A one-time upload does not enable autosave.
3. Automatic captain reports are sent 1.6 seconds after the last edit. Wait for **Saved** before closing the tab. Turning off report sharing on this device does not turn off private sync. Each account has one personal profile and one personal captain.
4. The captain's dashboard checks for updates every 30 seconds except while editing a review. After the initial load, it compares server revisions and fetches full reports and replies only for changed or missing profiles. Notifications are in-app by default; [Slack alerts](./SOS.md) require an optional Edge Function. Open the SOS, enter a comment and select **Save and send to learner**. This sends the current review and all previously saved assignments and comments for that learner. Failed uploads leave a local copy for retry.
5. The map, flight log and lesson check for replies every 30 seconds. The map notification stays until the learner selects **Mark as read** in the flight log. Learners can read replies and close requests in the lesson. Editing a question keeps the previous reply visible but reopens the SOS for the new version.
6. To change personal captains, select **Stop sharing and delete the shared report**. This deletes the shared report and reply, not private saves or existing local copies. Signing out does not clear the local cache.
