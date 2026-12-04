# Safety flags

A safety flag on the profile means a plan goes through `coach-safety-review` before the user sees
it. `coach-intake` sets the flags from the answers; `coach-checkin` adds one when something new
comes up (a new injury, pain that is getting worse, pregnancy). The front door copies them into
the launch block as `safety_flags`.

## The flags

| Flag | Set when | Level | What the reviewer checks |
|---|---|---|---|
| `par_q_positive` | Any PAR-Q answer is yes | stop until cleared | Hard training is blocked until the user confirms medical clearance. Only the holding plan (walking and light mobility) goes out. |
| `cardiac_symptoms` | Chest pain, fainting, or dizziness, now or in the last 12 months | stop | Same as above. Tell the user to see a doctor before training. |
| `pregnancy` | Pregnant, any trimester | caution | The `prenatal-postpartum` rules: no lying flat on the back after 20 weeks, no contact or fall risk, talk test intensity, calorie needs by trimester. |
| `postpartum` | Gave birth in the last 12 months | caution | Pelvic floor and diastasis recti progression, C-section timelines, breastfeeding calories. |
| `post_surgery` | Joint surgery in the last 24 months, or not yet cleared by the surgeon or physio | caution | The `post-knee-surgery` phase rules, banned movements, and the surgeon's or physio's limits from `decisions`. |
| `active_injury` | Pain of 4 or more out of 10, or pain that gets worse with training | caution | The `injury-prep` pain rules and swaps. Nothing that reproduces the pain. |
| `older_adult` | Age 60 or more | caution | The `older-adults` rules: balance work, fall risk, slower progression, bone health. |
| `chronic_condition` | Diabetes, high blood pressure, heart, kidney, thyroid, autoimmune, asthma | caution | Intensity limits for the condition, and food rules (carbohydrate timing for diabetes, sodium for blood pressure, protein ceilings for kidney disease). Medical nutrition therapy goes to a dietitian. |
| `heart_rate_medication` | Beta blockers or similar | note | Use effort (talk test, RPE) instead of heart rate zones. |
| `glp1_medication` | GLP-1 medication | note | Protein first, smaller meals, resistance training to keep muscle. |
| `eating_disorder_risk` | Past eating disorder, or signs now (very low intake, fear foods, compensating with exercise) | stop for food targets | No calorie deficit, no weighing targets. Refer to a professional. Training can continue at maintenance with the user's agreement. |
| `low_energy_availability` | Planned intake under about 25 kcal per kg of lean mass, or a missed period linked to training | caution | Raise the intake or cut the volume. |
| `allergy_severe` | Anaphylaxis risk | caution | No traces of the allergen anywhere in the meal plan or grocery list, including swaps. |
| `minor` | Under 18 | stop | Coach Elite is for adults. Say so kindly and suggest a qualified coach or the family doctor. |

## Rules

- A `stop` flag blocks the plan. The user gets the reason in plain words and the safe option.
- A `caution` flag delivers the plan with one short safety note at the top.
- A `note` flag changes how the plan is written but needs no message.
- A flag is cleared only by the user's own words ("my doctor cleared me on Nov 20"). Record the
  clearance in `decisions` with the date.
