# Memory

What Coach Elite remembers about a user, where it lives, and the rules for reading and writing it.

The shape below is fixed. It is stored by the **Elite Coach connector** when the session has
it, in the **Coach Hub** when it doesn't but can reach the hub, and in files otherwise. Agents
never see the difference because they only receive memory through the launch block.

## The four sections

### Profile

The intake answers, for training and food together. One record.

```yaml
name: Sam
units: metric                  # metric | imperial
age: 34
sex: female
height_cm: 168
weight_kg: 72
weight_trend: "down 3 kg in 6 months"
par_q: {q1: no, q2: no, q3: no, q4: no, q5: no, q6: yes, q7: no}
conditions: []
medications: []
injuries: [{area: knee, side: left, detail: "meniscus repair 2025", status: cleared}]
pregnancy: none                # none | pregnant (week N) | postpartum (week N, delivery type)
training_history: "2 years, 3x/week, gym"
working_weights: {squat: "60 kg x 5", bench: "40 kg x 5"}
equipment: [full gym]          # or what they have: [adjustable dumbbells to 24 kg, bands, pull-up bar]
days_available: 4
session_minutes: 60
goal: {type: fat_loss, target: "65 kg", by: 2027-04-01}
# with a dated event, add it to goal:
#   event: {kind: powerlifting_meet, date: 2027-03-13, detail: "83 kg class, 24 h weigh-in"}
#   kind: physique_show | powerlifting_meet | race | other; detail: division, weight class,
#   distance or the user's own words
#   once the date has passed: add a history note (type: note) with the result, and replace
#   goal (and event) with the next goal the user agrees to
activity: desk job, 7k steps
diet_pattern: none             # none | vegetarian | vegan | halal | kosher | pescatarian
allergies: [peanuts]
dislikes: [mushrooms]
cuisines: [persian, mediterranean]
household: [{who: self}, {who: child, age: 7}]
cooking: {skill: intermediate, weekday_minutes: 30, prep_day: Sun}
budget: moderate
macros: {kcal: 1850, protein_g: 140, carbs_g: 180, fat_g: 60, set_on: 2026-12-04}
safety_flags: []               # from safety-flags.md
updated_on: 2026-12-04
```

### History

One entry per event, newest last. Plans, check-ins, form reviews, and a one-line summary of each
conversation.

```yaml
- date: 2026-12-04
  type: workout_plan           # week_plan | workout_plan | meal_plan | checkin | form_review | intake | note
  week_start: 2026-12-07
  summary: "4-day upper/lower, block week 1 of 4, deload in week 4."
  file: coach-elite/sam/plans/2026-12-07-workout.json
```

### Preferences

How the user likes to work: units, remember (yes or no), export format, `training_days` (the
days they train, such as `[Mon, Tue, Thu, Sat]`, from the intake or the last plan), `checkin_schedule`
(the weekly check-in: status, `day` as `Mon` to `Sun`, `time` as 24-hour `HH:MM`, an IANA time
zone and the scheduled task's id, `weekly-loop.md`),
plan start day, tone notes, and `hub_url` (their Coach Hub, kept
for reference; the hub is found as **Find the hub** says, not from here).

### Decisions

Standing choices that every future plan must respect. Each one has the date and the reason.

```yaml
- date: 2026-12-04
  decision: "No barbell back squat; use goblet and box squats."
  reason: "Left knee, by the user's physio."
```

## Where memory lives

Use the first of these the session can reach, and only that one: never split one person's
memory across two stores.

1. **The Elite Coach connector** (preferred). Memory kept in the person's Chezwoody account at
   `coach.chezwoody.com`, through the connector's tools. It works in every Claude app and in
   scheduled runs. Week pages, exports and the week data file still land where `SKILL.md` and
   `orchestration.md` (section 5) say; the memory itself is kept only in the account.
2. **The Coach Hub**. One artifact page with a database, where each person's memory, weeks,
   ticks and weigh-ins sit in their own private folder.
3. **Files** in the working directory, when there are no artifact database tools (for example
   Claude Code on a computer without the claude.ai connectors).
4. **The conversation only**, when none of these works. Say once that it will not carry over.

### The Elite Coach connector

**Is it there?** The session has the connector when it has this server's tools: `get_memory`,
`save_profile`, `save_week` and the rest below, under the `elite-coach` server, with a prefix
such as `mcp__plugin_coach-elite_elite-coach__` (from this plugin) or the name the person gave
the connector in Claude's settings. A tool called `get_memory` from another server is not it.
This plugin adds it on its own, at `https://coach.chezwoody.com/mcp`. In Claude Code it may be
listed as needing sign-in, with no tools yet: tell the person once to run `/mcp`, pick
`elite-coach` and sign in with their Chezwoody account. In the Claude apps, the first call
asks them to sign in.

**Signing in and access.** If a tool answers that the account isn't on the invite list, or that
it doesn't have access, say so in one line, in the tool's own words. If the connector can't be
reached at all, or asks to sign in and the person doesn't, do the same. Don't ask again in the
same conversation. Then:

- If the person has used the connector before (preferences in the hub or files say
  `moved_to_connector`, or they say so), their memory is in the account: work in the
  conversation only, say their coaching can't be read or saved right now, and never create a
  hub, files or a new profile in this run.
- Otherwise carry on with the next store in the list above, for this conversation.

**Read** with one `get_memory` call at the start of every run. If it says `new_person`, look
for memory in the other stores before any intake: run steps 1 and 2 of **Find the hub** (never step 3:
don't create one) and look for a `coach-elite/<name>/` folder, unless the session has neither the artifact tools nor files. If
either holds memory, use it for this run, keep saving there, and offer the move (**Move to the
connector**). Only when neither does is this a new person. `get_memory` returns `new_person`, the
profile, preferences, decisions, recent history (newest last), the latest week's dates,
`weeks_saved`, recent weigh-ins and `up_next`. Read a whole week, with what was ticked, with
`get_week` (its `start`, or none for the latest), and older history with `list_history`.

**Write** with the tool for each section. Every write needs the person's local date where it
asks for one (preferences hold their time zone; ask for their city if it's missing).

| Section | Tool |
|---|---|
| Profile | `save_profile`. It merges top-level fields only: a field you send replaces that whole field, and a field sent as `null` is removed. Send an object field (`goal`, `macros`, `cooking`, `injuries`) whole, with every key it keeps, never just the key that changed. Set `updated_on`. |
| Preferences | `save_preferences`, the same way: change `checkin_schedule` by sending all of it (`status`, `day`, `time`, `time_zone`, `task_id`), or the task id is lost |
| Decisions | `add_decision`; `remove_decision` with the exact text to drop one |
| History | `add_history` with `type`, `summary`, `date` and `week_start`, one entry per event (the History shape above without `file`) |
| A planned week | `save_week` with the week data (`week-data.md`). It checks the week the way `build_week_page.py --check` does and saves only when it passes: fix what it lists and send it again. |
| Weigh-ins | `log_weigh_in` (a second one on the same day replaces the first) |
| Ticks | `log_sets`, when the person tells you what they did ("I did all of Monday", "bought the groceries"). Keys as in the `log-` row of the Coach Hub table below; a grocery key is the section and the line exactly as the page shows it, such as `Produce\|Spinach, 300 g`. |
| Up next | `set_next` with `week_start` and `items` (`action`, `why`, `when`); the server sets the time (`weekly-loop.md`, section 6) |
| Forget | `forget` with a `scope` and `confirm: true`, after the person said yes (**Rules** below) |

**Week log for check-ins.** Before launching `coach-checkin`, read the week under review with
`get_week` and take the weigh-ins from `get_memory`. Pass them as `inputs.week_log`, in the same
shape as with a hub. The person can also log a workout in the Chezwoody portal (`/coach`). Those sets
are in the same log, and `results` beside `sets` holds what was lifted, under the same keys:
`{exercise, weight, unit, reps}`, where a value is null when it wasn't entered. Use those loads and reps
instead of asking for them. Ticks on a week page never reach the connector, only what is logged in the
portal or with `log_sets` and `log_weigh_in`, so the log may be empty or partial: then ask for sessions done along with what
the log can never hold, and never report an empty log as nothing done.

**Move to the connector.** If the person has memory in a Coach Hub or in a `coach-elite/<name>/`
folder and the connector now works for them, offer once to move it. Say first where it goes
(**People** below). Copy everything: the profile, preferences, decisions, history, every week
(`save_week` for each), each week's ticks (`log_sets` from its `log-<start>`), weigh-ins and Up
next. Read it back with `get_memory` and `list_history` and check the counts match. Then ask
before deleting the old copy, and say what that means: only the person's own folder
(`data/users/<id>/` and their `members/<id>` in a hub, or their `coach-elite/<name>/` folder).
Never delete the hub page: other people's coaching may be in it. Until the copy is checked,
keep using the old store, so nothing is split. Save `moved_to_connector: <date>` in preferences
in both places once done (the old copy's, if kept, so a later run knows to stop using it), and
on a no save `connector_offer: declined`, so you don't offer again.

**People.** With the connector, everyone signs in with their own Chezwoody account, and each
person reaches only their own coaching. The coach's owner (who runs coach.chezwoody.com) sees a
members list with each person's name, the day they joined and the last day they used it, never
their coaching. Before the first save, say so in one line: "I'll save this to your Chezwoody
account at coach.chezwoody.com. The coach's owner sees only your name and when you joined and
last used it." Access is by invitation from the coach's owner, outside
Claude: nobody invites or removes people from a chat (`sharing.md` is for Coach Hubs).

### The Coach Hub

The hub is a page built with
`python3 ${CLAUDE_PLUGIN_ROOT}/skills/coach/scripts/build_week_page.py --hub --out <dir>/coach-hub.html`.
It holds no data. Each person who opens it sees only their own folder, `data/users/<id>/`, which
the platform keeps private from everyone else, the hub's owner included. That is why one hub can
serve a few people (`sharing.md`) without anyone seeing another person's health details.

**Tools.** Use the artifact tools the session has: the `claude-artifacts` connector
(`publish_files`, `declare_capabilities`, `db_whoami`, `db_query`, `db_get`, `db_write`), or the
built-in Artifact tool with its database actions (`ArtifactData`). Both act as the user.

**Find the hub** at the start of every run, in this order:

1. `hub_url` in the conversation, or `coach-elite/hub.json` in the working directory (this file
   holds only `{"hub_url": "..."}`, never anything about the user).
2. Artifacts titled exactly "Coach Hub" (`list_artifacts` with `query: "Coach Hub"`, then keep
   only exact titles): the user's own first, then ones shared with them. Before using a shared
   one, check the user can save there: `db_whoami` on it must report a role of `interact` or
   higher. Skip any where it reports `view` (a Viewer, or someone from outside the hub's
   organization, or a hub they only once opened). One usable match: use it. More than one: ask
   which, naming whose each is. A shared hub belongs to someone else: follow `sharing.md`,
   section 7.
3. None: the user has no hub yet. Create one the first time they say yes to remembering.

**Create the hub** (once per user, after they said yes to remembering):

1. Build the page with `--hub` and publish it with the title `Coach Hub` and the icon `dumbbell`.
2. Declare its capabilities: the whole of
   `${CLAUDE_PLUGIN_ROOT}/skills/coach/assets/hub-capabilities.json`, as it is. Its rules keep each
   person's folder private and let only the owner read the People list (`sharing.md`). Keep the
   declaration whole on every later call: a capability or rule left out is removed.
3. Save the link as `hub_url` in preferences, and write `coach-elite/hub.json` when the session
   can write files. It is the one file a hub user gets under `coach-elite/`
   (orchestration.md, section 5).

**Read** with `db_whoami` (the user's `<id>`), then one `db_query` of the collection
`data/users/<id>`. Every document has a `kind`:

| Document id | kind | What it holds |
|---|---|---|
| `profile` | profile | The profile above, one document |
| `preferences` | preferences | The preferences above |
| `decisions` | decisions | `items`: the decisions above |
| `h-<date>-<short name>` | history | One history entry: `kind: history`, `date`, `type` (week_plan, workout_plan, meal_plan, checkin, form_review, intake, note), `week_start`, `summary`. The History section's YAML above is the same entry plus `kind`; without `kind: history` the page doesn't show it |
| `week-<start>` | week | One planned week: `start`, `end`, `saved_at`, `data` (the week data, `week-data.md`) |
| `log-<start>` | log | Written by the page: `sets` ticked, keyed `<Day>-<exercise index>-<set index>` (both counted from 0, so `Mon-0-2` is the third set of Monday's first exercise); `grocery` ticked, keyed `<section>\|<line>`, the line as the page shows it (`<item>, <qty>` when there is a quantity) |
| `weigh-<date>` | weigh_in | Written by the page or by Claude: `date`, `value`, `unit`, `source` |
| `next` | next | The orchestrator's latest actions, replaced each run: `made_at`, `week_start`, `items` (`action`, `why`, `when`). The hub shows them as Up next (`weekly-loop.md`, section 6) |

**Members** (`members/<id>`, outside the user's folder) are written by the page and read only by
the hub's owner: `sharing.md`.

**Update an existing hub** after a plugin update: declare `hub-capabilities.json` first, then
republish the page built with `--hub` to the same artifact. A hub made before Phase 4 has no
rules yet, so it needs both steps before anyone else joins it.

**Write** with `db_write`, one call at a time. A document that exists needs its `ifVersion` from
your latest read; on a conflict, read it again and resend. For a week, write the document that
`build_week_page.py <week.json> --hub-doc <file>` produces, to `data/users/<id>/week-<start>`.
Never write `log-` documents: the page owns them.

**Week log for check-ins.** Before launching `coach-checkin`, read this week's `log-<start>`
and recent `weigh-<date>` documents and pass them as `inputs.week_log`: sessions with every set
ticked, sets done out of planned per day, and the weigh-ins with dates. Ask the user only for
what the log cannot hold (loads, reps, effort, sleep, energy, how the meals went).

**Move from files.** If the user has a `coach-elite/<name>/` folder and now has a hub, offer once
to copy it into the hub. Copy, read it back, then ask before deleting the files.

### Files

A folder in the working directory. `<name>` is the profile's `name` in lowercase with spaces
replaced by hyphens (`Sam Lee` becomes `sam-lee`), the same rule the tracker script uses. Always
use this form, never the name as typed.

```
coach-elite/<name>/
├── profile.yaml
├── history.yaml
├── preferences.yaml
├── decisions.yaml
└── plans/                     # one JSON per plan, plus the trackers
```

### Every store

- **Read** at the start of every run. If there is more than one user folder, ask which one. If
  there is nothing, the user is new.
- **Write** only what the user approved (orchestration.md, section 5). Nothing is stored until
  the user said yes to remembering. When they said no, plans and trackers are saved in the
  working directory instead (orchestration.md, section 2, `remember`).

## Rules

- Never ask for something memory holds. Confirm it instead when it may have changed (weight,
  days available, injuries).
- A value older than 8 weeks for weight, working weights or days available is stale: confirm it
  before planning.
- **Show:** `/coach-elite:coach profile` shows the four sections in plain words, never the raw
  files.
- **Forget:** `/coach-elite:coach forget` confirms once, then deletes the user's memory and says
  what was deleted. With the connector that is `forget` with `scope: everything`, and also any old hub folder or
files copy kept after a move (**Move to the connector**); in the hub,
  every document in `data/users/<id>/` and their `members/<id>`; in files, the user's folder. Delete a weekly check-in task first, while
  `checkin_schedule.task_id` still exists (`weekly-loop.md`, section 5). If this session has no
  scheduling tool or the delete fails, tell the user the task's name ("Coach Elite weekly
  check-in") and to delete it in the Claude app, then go on. In someone else's hub, say that the page
  writes a fresh `members/<id>` (with a new join date) the next time they open it, so if they are
  leaving, the hub's owner should remove them next (`sharing.md`, section 6). The confirmation says that this also removes their plans, ticks and trackers,
  and offers to keep the plans first (as week pages or files in the working directory). The hub
  page itself stays until the user asks to delete it. Only its owner can delete it, and that
  deletes every member's coaching too (`sharing.md`, section 6). A request to forget only part
  ("forget my injury notes") removes only those fields: with the connector, `save_profile` with
  those fields set to `null`, or `forget` with one scope (`history`, `weeks`, `weigh_ins`, ...).
- Health details are saved only after the user saw them and said yes.
