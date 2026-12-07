# Coach Elite

Your personal coach for training and food. Coach Elite learns your goals once, then makes sure
you start every week with two plans: a workout plan and a meal-prep plan built around the same
training days. Every week it checks in, adjusts, and plans the next one.

Install it from this marketplace:

```bash
/plugin install coach-elite@payman-plugins
```

The plugin adds the **Elite Coach connector** (`https://coach.chezwoody.com/mcp`). Sign in with
your Chezwoody account when Claude asks (in Claude Code, run `/mcp` and pick `elite-coach`), and
your coaching is kept there (see Memory). The connector is invite-only for now; without it,
Coach Elite works as before. For scheduled check-ins in the Claude app, also add Elite Coach in
Claude's settings, Connectors.

Then type `/coach-elite:coach` to start, or just ask ("plan my week", "check my squat", "what's next").

## How it works

One front door runs a small team of agents. You only ever talk to the front door. It works out
what you need, asks everything in one round, sends the work to the right agent, has the plan
checked, and delivers it.

```
                 /coach-elite:coach  (the front door)
                          │
   ┌──────────┬───────────┼────────────┬─────────────┬────────────┐
   ▼          ▼           ▼            ▼             ▼            ▼
orchestrator intake  workout-planner meal-planner  check-in   form-review
                          │            │
                          └─────┬──────┘
                                ▼
                 safety-review (only with a health flag)
                                ▼
                         quality-review
                                ▼
                            you get it
```

| Agent | Job | Skills it uses |
|---|---|---|
| `coach-orchestrator` | Ranks what to do next this week | memory, the weekly goal |
| `coach-intake` | One intake for training and food; sets safety flags | `client-intake`, `nutrition-intake` |
| `coach-workout-planner` | The weekly workout plan and tracker | `program-design` plus the lenses below |
| `coach-meal-planner` | Macros, the meal-prep plan, the grocery list, recipes | `macro-targets`, `weekly-meal-plan`, `grocery-list`, `recipe-details` plus the lenses below |
| `coach-checkin` | Push, hold, regress or deload, for training and food | `weekly-checkin`, `progress-checkin`, `plateau-detection` |
| `coach-form-review` | Lifting form from video or pose data | `form-correction` |
| `coach-safety-review` | Checks a plan for users with a health flag | the lens for each flag |
| `coach-quality-review` | Checks plain English and the numbers before delivery | `references/plain-english.md` |

**Specialties are skills, not agents.** A 45-year-old after knee surgery who wants to lose fat
needs three lenses in one plan. One planner loads all three and resolves the conflicts as it
writes.

- **Training lenses:** `beginner-foundations`, `elite-athlete`, `older-adults`,
  `prenatal-postpartum`, `post-knee-surgery`, `injury-prep`, `coach-development`, `hypertrophy`,
  `fat-loss`, `maintenance`, `body-recomp`, `functional-training`, `hiit-conditioning`,
  `bodybuilding-prep`, `powerlifting`, `endurance-hybrid`, `home-minimal-equipment`.
- **Food lenses:** `mediterranean-cuisine`, `persian-cuisine`, `indian-cuisine`,
  `asian-cuisine`, `italian-cuisine`, `quick-prep-meals`, `family-with-children`,
  `family-with-elderly`.

Only the front door triggers on its own. The other skills are marked
`disable-model-invocation: true`, and agents read them by path when your situation needs them.

## The weekly loop

1. **Sunday (or your prep day):** check in on the week, then get next week's workout plan and
   meal-prep plan.
2. **Through the week:** train, cook, log.
3. **Next Sunday:** check in again. The check-in's changes feed straight into the next plans.

Say "check in with me every Sunday" and Coach Elite puts it on a schedule (scheduled tasks in the
Claude app). On check-in day it reads what you ticked and weighed in your hub, or what you told it with the
connector, sends you a
one-line summary and only the few questions it can't answer, and builds next week once you
reply. It never plans without your answers. Coach Elite keeps an **Up next** list with what's due
and when your check-in is. Say "move my check-in to Saturday" or "stop my check-ins" any time.

## Memory

Coach Elite remembers your profile, your history, your preferences and your standing decisions
(like "no barbell squats for the left knee"), so you never repeat your intake. Nothing is saved
until you say yes, and health details are always shown to you before they are saved.

It lives in the first of these that works for you:

1. **Your Chezwoody account**, through the Elite Coach connector. It works in every Claude app
   and every session. Each week is its own page; tell Coach Elite what you did and it logs it.
   Say "forget my data" to delete it all.
2. **Your Coach Hub**, one page on claude.ai, described below.
3. Files in your working directory.

If you already use a hub or files, Coach Elite offers once to move them to your account.

Your **Coach Hub**:

- It opens on this week's plan, with a week picker for earlier weeks.
- Sets you tick, groceries you check off and the weight you log there are saved, and your next
  check-in reads them, so you only answer what they can't show.
- History and About you tabs show your plans, check-ins, standing choices and what Coach Elite
  remembers.
- Everything about you sits in your own private part of the hub. Nobody else who opens it can
  see it, the person who owns the hub included.

## Sharing your hub

You can share your Coach Hub with people in your claude.ai organization. Say "invite someone to
my hub" and Coach Elite walks you through it:

- You add them in the hub's Share menu with **Contributor** access. Never make anyone an Editor:
  an Editor can change the page's code.
- They install Coach Elite and say "plan my week". Their coaching goes in their own private part
  of your hub.
- As the hub's owner, you get a People tab with each person's name, the day they joined and the
  last day they opened the hub. You never see their plans, weigh-ins or health details, and
  Coach Elite won't tell you about them.
- Someone outside your organization can't save to your hub, so Coach Elite gives them their own.
- To remove someone, they say "forget me" if they want their details deleted, then you remove
  them in the Share menu and from the People tab.

Without the claude.ai artifact tools (for example Claude Code on a computer without its
connectors), memory is saved in a `coach-elite/<name>/` folder in your working directory instead.

- `/coach-elite:coach profile` shows what it remembers.
- `/coach-elite:coach forget` deletes it.

## Outputs

Every new week shows up in your Coach Hub (or, without one, as its own "Your week" page):

- **The week board:** seven days with the session or rest day, the day's calories split into
  protein, carbs and fat, the prep days, and the check-in.
- **Training:** every session with sets, reps, effort, rest and weights, with boxes to tick
  each set.
- **Meals and prep:** each day's meals against the targets, the prep-day steps with times, and
  how long each dish keeps.
- **Grocery list:** grouped by store section, with boxes to tick as you shop.
- **Progress:** your weight trend against the goal, and your main lifts.

The page has **Download Excel** and **Download PDF** buttons. The Excel file has one tab per
training day (with columns to log every set), plus Cardio, Meals, Prep, Grocery and Progress log
tabs, and it opens in Google Sheets when you upload it to Google Drive. Your hub link stays the
same, and it always opens on the current week.

The page is built by `skills/coach/scripts/build_week_page.py` from one week data file
(`skills/coach/references/week-data.md`). Without the Artifact tool, it is saved as an HTML file
you open in a browser. In chat, Coach Elite adds one small visual when it helps, such as a week
strip, a macro split or a check-in decision (`skills/coach/references/widgets.md`).

## Layout

```
plugins/coach-elite/
├── .claude-plugin/plugin.json
├── .mcp.json               # the Elite Coach connector
├── .claude-plugin/icon.png # the listing icon
├── CHANGELOG.md
├── evals/                  # claude plugin eval cases
├── agents/                 # the 8 agents
├── skills/
│   ├── coach/              # the front door
│   │   ├── SKILL.md
│   │   ├── references/     # orchestration contract, memory, sharing, weekly loop,
│   │   │                   # safety flags, week data, widgets, first run, menu
│   │   ├── assets/         # the week page and Coach Hub template, the hub's
│   │   │                   # declaration, and an example week
│   │   ├── scripts/        # build_week_page.py
│   │   └── evals/          # routing evals
│   └── <domain skills>/    # training and food skills, each with its own evals
└── references/             # training-standards, nutrition-principles, plain-english,
                            # visual-aids, output-formats
```

## Shared references

- `training-standards.md` holds the numbers for training: RPE and RIR, weekly volume, deloads,
  protein and calorie anchors, cardio zones, progression models, and the pain scale.
- `nutrition-principles.md` holds the numbers for food, summarizing the Dietary Guidelines for
  Americans 2025-2030 (https://www.dietaryguidelines.gov).
- `plain-english.md` is the writing style for everything you read. If the `plain-english` skill
  is installed, it is loaded too.
- `visual-aids.md` says when a reply needs a visual and which kind.
- `output-formats.md` says which delivery formats to offer for each kind of outcome.

## Tests

Each skill ships an `evals/evals.json` (the `skill-creator` format). The front door's evals in
`skills/coach/evals/evals.json` check routing: which agents run, in what order, and when the
safety stop applies. The domain skills do not trigger on their own, so run their evals with the
skill loaded directly (for example with `skill-creator`); they test the skill's content, not
when it triggers.

`evals/` holds cases for `claude plugin eval`. They run the whole plugin against a model and
grade what it does: which agents it launches, and what the reply says. Several start from a
returning user, written by each case's `setup.sh`, so run them with `--scaffold`:

```bash
claude plugin eval plugins/coach-elite --scaffold --allow-tools Write --runs 1
```

Cases that need the Coach Hub or a scheduling tool stay in `skills/coach/evals/evals.json`, because
an eval run has neither.

## Not medical advice

Coach Elite gives training and nutrition coaching, not medical advice. It screens for health
risks and stops hard training when a screen is positive. See `LICENSING.md`.
