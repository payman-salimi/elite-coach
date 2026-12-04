# Memory

What Coach Elite remembers about a user, where it lives, and the rules for reading and writing it.

The shape below is fixed. Where it is stored changes by phase: today it is files in the working
directory, and Phase 3 moves it to the Coach Hub artifact. Agents never see the difference
because they only receive memory through the launch block.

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
equipment: [full gym]
days_available: 4
session_minutes: 60
goal: {type: fat_loss, target: "65 kg", by: 2027-04-01}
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
  kind: workout_plan           # workout_plan | meal_plan | checkin | form_review | intake | note
  week_start: 2026-12-07
  summary: "4-day upper/lower, block week 1 of 4, deload in week 4."
  file: coach-elite/sam/plans/2026-12-07-workout.json
```

### Preferences

How the user likes to work: units, remember (yes or no), export format, reminder schedule
(offered, accepted, declined), plan start day, tone notes, and `week_page_url` (the link to
their week page, republished every week).

### Decisions

Standing choices that every future plan must respect. Each one has the date and the reason.

```yaml
- date: 2026-12-04
  decision: "No barbell back squat; use goblet and box squats."
  reason: "Left knee, by the user's physio."
```

## Where memory lives (Phase 1)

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

- **Read** at the start of every run. If there is more than one user folder, ask which one. If
  there is none, the user is new.
- **Write** only what the user approved (orchestration.md, section 5). The folder is created only
  when the user said yes to remembering. When they said no, nothing goes in `coach-elite/`: plans
  and trackers are saved in the working directory instead (orchestration.md, section 2,
  `remember`).
- If the session cannot write files, keep memory in the conversation and say once that it will
  not carry over to the next conversation.

## Rules

- Never ask for something memory holds. Confirm it instead when it may have changed (weight,
  days available, injuries).
- A value older than 8 weeks for weight, working weights or days available is stale: confirm it
  before planning.
- **Show:** `/coach-elite:coach profile` shows the four sections in plain words, never the raw
  files.
- **Forget:** `/coach-elite:coach forget` confirms once, then deletes the user's folder and says
  what was deleted. The confirmation says that the folder also holds their plans and trackers,
  and offers to keep those (move them to the working directory) before deleting the rest. A
  request to forget only part ("forget my injury notes") removes only those fields.
- Health details are saved only after the user saw them and said yes.
