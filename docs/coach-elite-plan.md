# Coach Elite v1 plan

Coach Elite becomes one front door with a team of agents, modelled on the Atlas plugin. Its goal
is simple: every user ends each week with next week's workout plan and meal-prep plan, built
around the same training days.

## Decisions

| # | Decision | Answer |
|---|---|---|
| 1 | Where memory and users live | Start with the Coach Hub artifact (option A). Move to our own server (option B) once the flow is proven. |
| 2 | Merge `nutrition-coach` into the plugin | Yes. `nutrition-coach` stays for one release as a pointer. |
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
| 2. Weekly plan page | One "Your week" artifact page (Training, Meals and prep, Grocery list, Progress) with exports to Excel, PDF and Google Sheets; the widget library; the copy pass on the page | Done, waiting for review |
| 3. Memory | Coach Hub artifact as the memory store, behind the same shape as Phase 1 | Planned |
| 4. Users | Invites, the admin role, the privacy rules | Planned |
| 5. Weekly loop | Scheduled check-in and planning, the orchestrator's next actions on a schedule | Planned |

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
- Ticks (sets done, groceries bought) are kept in the browser for now. Phase 3 moves them to the
  Coach Hub so check-ins can read them.

## Skills to add later

| New skill | Covers |
|---|---|
| `hiit-conditioning` | Interval formats, work-to-rest ratios, fitting them around lifting days |
| `bodybuilding-prep` | Contest prep, peak week, posing practice |
| `powerlifting` | Training for a total, peaking for a meet |
| `endurance-hybrid` | Running or cycling alongside lifting |
| `home-minimal-equipment` | Dumbbells-only and bodyweight programs |

## Open questions

- The root README says to add the marketplace with `payman-salimi/claude-plugins`, but this repo
  is `payman-salimi/elite-coach`. Which one is right?
- Should the repo be renamed to match the plugin (`coach-elite`)?
