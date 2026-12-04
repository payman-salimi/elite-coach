# Coach Elite

Your personal coach for training and food. Coach Elite learns your goals once, then makes sure
you start every week with two plans: a workout plan and a meal-prep plan built around the same
training days. Every week it checks in, adjusts, and plans the next one.

Install it from this marketplace:

```bash
/plugin install coach-elite@payman-plugins
```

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
  `fat-loss`, `maintenance`, `body-recomp`, `functional-training`.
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

## Memory

Coach Elite remembers your profile, your history, your preferences and your standing decisions
(like "no barbell squats for the left knee"), so you never repeat your intake. For now it is
saved in a `coach-elite/<name>/` folder in your working directory, and only after you say yes.
Health details are always shown to you before they are saved.

- `/coach-elite:coach profile` shows what it remembers.
- `/coach-elite:coach forget` deletes it.

## Outputs

Every plan comes in chat first, in plain English, with a visual when it helps. The workout plan
also comes as an Excel tracker built by `skills/program-design/scripts/build_tracker.py`
(requires `openpyxl`). Other formats (Google Sheet, Artifact page, Doc, PDF) are offered when the
session has the tools for them.

## Layout

```
plugins/coach-elite/
├── .claude-plugin/plugin.json
├── agents/                 # the 8 agents
├── skills/
│   ├── coach/              # the front door
│   │   ├── SKILL.md
│   │   ├── references/     # orchestration contract, memory, safety flags, first run, menu
│   │   └── evals/          # routing evals
│   └── <domain skills>/    # training and food skills, each with its own evals
└── references/             # training-standards, nutrition-principles, plain-english,
                            # visual-aids, output-formats, DGA 2025-2030
```

## Shared references

- `training-standards.md` holds the numbers for training: RPE and RIR, weekly volume, deloads,
  protein and calorie anchors, cardio zones, progression models, and the pain scale.
- `nutrition-principles.md` and `DGA26-30.pdf` hold the numbers for food.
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

## Not medical advice

Coach Elite gives training and nutrition coaching, not medical advice. It screens for health
risks and stops hard training when a screen is positive. See `LICENSING.md`.
