# Week data

The one shape for a planned week. The workout planner fills `training`, the meal planner fills
`meals` and `grocery`, and the front door adds the rest and builds the "Your week" page from it
with `${CLAUDE_PLUGIN_ROOT}/skills/coach/scripts/build_week_page.py`. A full example is `assets/week-example.json`.

Units follow `user.units`: kilograms and centimetres for `metric`, pounds for `imperial`. Dates
are `YYYY-MM-DD`. Days are `Mon` to `Sun`.

```yaml
version: 1
user: {name: Sam, units: metric}
week:
  start: 2026-12-07           # any weekday; the board starts here
  end: 2026-12-13              # start + 6 days
  checkin: 2026-12-13          # a date inside the week
  block_week: 1                # optional
  block_weeks: 5               # optional
goal: "Fat loss, 72 kg to 65 kg by 2027-04-30, keep strength"
safety_note: ""                # the one-line caution from the safety review, or empty

training:                      # from coach-workout-planner (data.training)
  split: "4-day upper/lower"
  progression: "Double progression: ..."
  training_days: [Mon, Tue, Thu, Sat]
  days:
    - day: Mon
      date: 2026-12-07
      name: "Upper A"
      goal: "Keep bench strength and build back and shoulder work"
      warmup: ["Easy rower | 5 min"]
      exercises:
        - {name: Bench press, sets: 3, reps: "6-8", rpe: "7", rest: "2-3 min", weight: "35 kg", notes: "..."}
      cardio: ["Zone 2 bike | 15 min"]      # a run or ride day has its run here and no exercises
      cooldown: ["Doorway chest stretch | 2 x 30 s"]
      note: "Coach's note for the day, or empty"
  cardio: [{day: Mon, type: "Zone 2 bike", duration: "15 min", target: "..."}]   # day may also be "Every day"
  recovery: {sleep: "7-9 h", protein: "145-175 g a day", steps: "8,000 a day"}
  block_plan: [{week: 1, dates: "Dec 7 to 13", focus: "..."}]

meals:                         # from coach-meal-planner (data.meals)
  targets:
    training_day: {kcal: 1705, protein_g: 145, carbs_g: 180, fat_g: 45}
    rest_day: {kcal: 1465, protein_g: 145, carbs_g: 120, fat_g: 45}
  excluded: [peanuts, mushrooms]
  days:
    - day: Mon
      date: 2026-12-07
      type: training            # training | rest; must match training.training_days
      targets: {label: "Long run day", kcal: 2100, protein_g: 145, carbs_g: 290, fat_g: 50}
                                # optional: this day's own targets (a long run, a refeed, a carb-up);
                                # without it the day uses meals.targets for its type
      meals:
        - {slot: breakfast, recipe: oats_t, name: "Overnight oats ...", kcal: 473, protein_g: 32, carbs_g: 53, fat_g: 14}
      totals: {kcal: 1739, protein_g: 147, carbs_g: 186, fat_g: 45}
  prep:
    - {day: Sun, date: 2026-12-06, minutes: 135, kind: main, steps: [{clock: "0:00", task: "..."}]}
  storage: [{item: "Saffron chicken", fridge_days: 4, last_day: Wed, freezer: "3 months", note: ""}]
  recipes:
    oats_t: {name: "Overnight oats ...", minutes: 5, ingredients: ["40 g rolled oats"], steps: [], swap: "..."}

grocery:                       # from coach-meal-planner (data.grocery)
  for: "1 person"
  sections: [{name: Produce, items: ["Tomatoes, 7 medium (about 800 g)"]}]
  label_checks: ["Walnuts: check for 'may contain peanuts'"]

progress:                      # from memory (front door)
  weight: [{date: 2026-12-04, value: 72}]
  target: {value: 65, by: 2027-04-30}
  lifts: [{name: Squat, history: [{date: 2026-12-04, load: "60 kg x 5"}]}]
```

## Rules

- A week can hold only `training` or only `meals` when the user asked for one plan. The page
  shows what it has.
- Each day's `totals` must equal the sum of its meals. The builder checks this, and checks that
  food training days match the training days in both directions.
- A session day is any day with a session: lifting, or a run or ride on its own (a `training.days`
  entry with its `cardio` and no `exercises`). Every session day is in `training_days` and is a
  `training` day for food.
- A day that needs its own food targets (a long run, a refeed, a peak-week carb-up) carries
  `targets` with a short `label`. Its totals are held to those targets instead of the type's.
- Each `day` must match its `date`, appear once, and fall inside the week. Numbers are plain
  numbers, never text like "about 400".
- `prep` dates may fall before `week.start` (Sunday prep for a Monday week). The page shows that
  prep day in the header.
- Text is plain English, written for the user. The page shows it as text, never as HTML.
- Run `python3 ${CLAUDE_PLUGIN_ROOT}/skills/coach/scripts/build_week_page.py week.json --check` before building. Fix every problem
  it prints; never build a page from data that fails the check.
