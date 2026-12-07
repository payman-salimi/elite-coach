# Coach Elite v1 plan

Coach Elite becomes one front door with a team of agents, modelled on the Atlas plugin. Its goal
is simple: every user ends each week with next week's workout plan and meal-prep plan, built
around the same training days.

## Decisions

| # | Decision | Answer |
|---|---|---|
| 1 | Where memory and users live | Start with the Coach Hub artifact (option A). Move to our own server (option B) once the flow is proven. |
| 2 | Merge `nutrition-coach` into the plugin | Yes. `nutrition-coach` stayed for one release as a pointer and was removed in 1.0. |
| 3 | Main user | A person coaching themselves. An admin invites friends or family and manages access, and never sees anyone's health details or plans. |
| 4 | Plugin name | `coach-elite` |
| 5 | Specialist agents (bodybuilding, HIIT and so on) | No. Specialties are skills; agents are split by job. The one exception is a safety reviewer for users with a health flag. |
| 6 | Copy pass | `references/plain-english.md` is the base for every user. `anthropic-skills:copywriter` runs on top when installed. |

## Agents

| Agent | Job |
|---|---|
| `coach-orchestrator` | Ranks what to do next this week |
| `coach-intake` | One intake for training and food; sets safety flags |
| `coach-workout-planner` | The weekly workout plan and tracker |
| `coach-meal-planner` | Macros, the meal-prep plan, the grocery list, recipes |
| `coach-checkin` | Push, hold, regress or deload, for training and food |
| `coach-form-review` | Lifting form from video or pose data |
| `coach-safety-review` | Checks a plan for users with a health flag |
| `coach-quality-review` | Checks plain English and the numbers before delivery |

The front door (`/coach-elite:coach`) is a skill, not an agent, because subagents cannot launch
other subagents in Claude Code. It is the only part that launches agents.

## Phases

| Phase | What ships | Status |
|---|---|---|
| 0. Plan | This doc and the decisions above | Done |
| 1. Restructure | Rename to `coach-elite`, merge the nutrition skills, the front door, the orchestration contract, 8 agents, safety flags, the memory shape (stored as files for now), routing evals | Done (merged) |
| 2. Weekly plan page | One "Your week" artifact page (Training, Meals and prep, Grocery list, Progress) with exports to Excel, PDF and Google Sheets; the widget library; the copy pass on the page | Done (merged) |
| 3. Memory | Coach Hub artifact as the memory store, behind the same shape as Phase 1; ticks and weigh-ins saved there for check-ins | Done (merged) |
| 4. Users | Invites, the admin role, the privacy rules | Done (merged) |
| 5. Weekly loop | Scheduled check-in and planning, the orchestrator's next actions on a schedule | Done (merged) |
| 6. More specialties | Five new lenses: `hiit-conditioning`, `bodybuilding-prep`, `powerlifting`, `endurance-hybrid`, `home-minimal-equipment`; a dated event on the goal | Done (merged) |
| 7. Polish and launch | Evals that run with `claude plugin eval`, fixes from them, the old plugins removed, a changelog, 1.0.0 | Done (merged). 2.0 and 2.0.1 followed; see the CHANGELOG and `chezwoody-platform-plan.md` |

## Phase 1 notes

- Only the front door triggers on its own. The 31 domain skills are marked
  `disable-model-invocation: true`, and agents read them by path when the user's situation needs
  them. This keeps each agent's context small: a planner reads only the lenses that fit.
- Claude Code also supports preloading skills through an agent's `skills:` frontmatter. We do not
  use it yet, because it loads every listed skill in full on every launch.
- Memory has a fixed shape (profile, history, preferences, decisions). In Phase 1 it is stored in
  a `coach-elite/<name>/` folder in the working directory. Phase 3 swaps the storage for the
  Coach Hub artifact without changing what agents receive.
- Trackers and plan files are saved in `coach-elite/<name>/plans/`, next to the memory.

## Phase 2 notes

- The artifact sandbox blocks plain downloads and printing. The page builds the Excel file
  (SheetJS) and the PDF (jsPDF) in the browser and hands them over through the `downloads`
  capability. Opened from a file outside Claude, it falls back to a normal browser download.
- Google Sheets: the Excel file opens in Sheets when uploaded to Drive. With a Google connector,
  the front door can create a real Sheet from the same week data.
- One data shape (`skills/coach/references/week-data.md`) feeds the page. The planners return
  their parts of it, and `build_week_page.py --check` checks it (missing fields, meal totals,
  training days) before any page is built.
- One page per user, republished every week, so the user's link keeps working. Its link is
  stored in preferences as `week_page_url`.
- Ticks (sets done, groceries bought) were kept in the browser. Phase 3 moved them to the
  Coach Hub so check-ins can read them.

## Phase 3 notes

- **One page, two modes.** The Coach Hub is the week page built with `--hub`: it holds no data
  and reads each person's weeks, ticks, weigh-ins and memory from the artifact's database. The
  week page without a hub still works as before.
- **Privacy by the platform.** Everything about a person is in `data/users/<id>/`, which the
  platform keeps private from everyone else on the artifact, the owner included. The hub page
  shows nobody's data but the viewer's. This is what lets Phase 4 share one hub with a group
  while the admin never sees health details.
- **Documents.** `profile`, `preferences`, `decisions`, `h-<date>-<name>` (history),
  `week-<start>` (one planned week, about 30 KB of the 256 KB limit), `log-<start>` (ticks,
  written by the page), `weigh-<date>` (weigh-ins). Limits: 25,000 documents and 100 MB a hub.
- **Check-ins read the log.** The front door passes this week's ticks and weigh-ins to
  `coach-checkin` as `inputs.week_log` and asks only for what they can't show.
- **Fallbacks.** Without artifact database tools, memory stays in `coach-elite/<name>/` files
  (Phase 1), and the week is its own page (Phase 2).
- **Finding the hub.** `hub_url` in the conversation, `coach-elite/hub.json`, or the user's
  artifact titled "Coach Hub".
- **Checked in Phase 4:** a person invited to someone else's hub needs Contributor access to
  write their own folder; Viewers can read but not save.

## Phase 4 notes

- **Who can join.** Only people in the owner's claude.ai organization can save to a shared
  artifact, and only at Contributor access. Someone from outside can open the hub but not save,
  so Coach Elite gives them their own hub instead (decided 2026-12-04).
- **One admin, no Editors.** The admin is the hub's owner. An Editor could publish a page that
  reads every private folder, so Coach Elite never suggests Editor access.
- **What the admin sees.** One `members/<id>` document per person: `joined_at` and `last_seen`
  (at most one write a day). Names come from claude.ai at display time and are never stored. The
  People tab is shown to the owner only (decided 2026-12-04).
- **Rules.** `assets/hub-capabilities.json` is the hub's whole declaration: shared paths are
  admin-write, each `data/users/<id>/` and `members/<id>` belongs to its person, and only the
  admin reads `members/`. No rule is ever declared at `data` or `data/users`, which would open
  the private folders.
- **Invites are not stored.** Claude can't share an artifact. The admin adds people in the Share
  menu; Coach Elite explains the steps and keeps no invite list.
- **Checked on the real platform.** With these rules on the sample hub, a Contributor read and
  queried their own folder and wrote their own `members/<id>`; writes to someone else's
  `members/<id>` or a shared path were refused, and a Viewer could read their own folder but
  not save (`db_whoami` reports their role as `view`, which is how Coach Elite skips hubs it
  can't save to). The owner read the People list, and names resolved.
- **Honest limit.** The rules hold because the page keeps to them; a hub owner could publish
  other code. `sharing.md` says so, and offers anyone who'd rather not share their own hub.

## Phase 5 notes

- **Prepare, then ask** (decided 2026-12-04). The scheduled run reads the week from the hub,
  ranks next actions, and sends one message: a line on what the log shows and only the
  questions it can't answer. It plans once the user replies, never on assumptions.
- **Check-in only** (decided 2026-12-04). One scheduled run a week, on check-in day. No other
  nudges.
- **The schedule.** One task per user, named "Coach Elite weekly check-in", with a standalone
  prompt (`/coach-elite:coach weekly` and the hub link) and no coaching details. Its settings
  and id are in `preferences.checkin_schedule`, so the user can move or stop it in chat. A
  schedule that ends with the session isn't offered.
- **Up next.** The orchestrator's top three actions are saved to `data/users/<id>/next` and shown
  under the week board, with the check-in time.
- **New agent pass.** `coach-checkin` has a questions pass that returns a summary of the log and
  at most five questions; its record pass does the full check-in.

## Phase 6 notes

- **Five new lenses**, picked from the old "skills to add later" list (decided 2026-12-04). Each
  is a skill the planners read by path, with its own evals. No new agents.
  - `hiit-conditioning`: interval formats and fitting them around lifting.
  - `bodybuilding-prep`: physique show prep, peak week, posing.
  - `powerlifting`: training for a total and peaking for a meet.
  - `endurance-hybrid`: running or cycling alongside lifting.
  - `home-minimal-equipment`: dumbbell, band and bodyweight programs.
- **A dated event.** A show, meet or race is saved as `goal.event` (kind, date, detail). The
  lenses that peak for it count the weeks back from that date.
- **The meal planner reads three of them.** Show prep, race fuelling and making a weight class
  change the food, so `bodybuilding-prep`, `endurance-hybrid` and `powerlifting` tell the meal
  planner what changes: the first two in a "For the meal planner" section, powerlifting in its
  weight-class section.
- **Plain bodybuilding.** A bodybuilding goal with no show stays with `hypertrophy`.

## Phase 7 notes

- **Polish and launch** (decided 2026-12-04). No new features.
- **Evals that run.** `plugins/coach-elite/evals/` holds cases for `claude plugin eval`. Cases
  for a returning user start from a test profile that each case's `setup.sh` writes. Cases that
  need the Coach Hub or a scheduling tool can't run there and stay in the skill-creator file.
- **The old plugins are gone.** `elite-coach` and `nutrition-coach` are removed from the
  marketplace; the root README says how to switch.
- **1.0.0**, with `CHANGELOG.md`.

## Settled

- The marketplace is added with `payman-salimi/elite-coach`. The repo keeps the name
  `elite-coach`; the plugin inside it is `coach-elite`.
