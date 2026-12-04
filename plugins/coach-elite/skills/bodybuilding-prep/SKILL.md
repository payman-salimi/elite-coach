---
name: bodybuilding-prep
description: Programming specialty for contest prep for a physique show (bodybuilding, classic physique, men's physique, bikini, figure, wellness). Use this whenever the client says "contest prep", "show prep", "I'm competing", "my first show", "stage weight", "peak week", "posing", "NPC", "IFBB", "CPA", "WNBF", or names a physique division and a show date. Layered on top of program-design, this skill plans the prep backward from the show date, sets the rate of loss, keeps training hard in a deficit, ramps cardio, schedules refeeds and posing, runs a conservative peak week, and plans the reverse diet. The meal planner reads its "For the meal planner" section. An ordinary bodybuilding program with no show is the hypertrophy lens, not this one. Anyone with an eating disorder risk flag does not get a prep.
disable-model-invocation: true
---

# Bodybuilding prep

Contest prep is a long, controlled diet with a hard deadline. The goal is to arrive on stage as lean as possible while keeping as much muscle as possible. The client who starts early and loses slowly almost always looks better than the one who crashes in the last 8 weeks.

## Before you start

Prep is one of the most mentally demanding things in fitness. Screen first.

- **`eating_disorder_risk` flag: do not run a prep.** Not a modified prep, not a "light" prep. Say so kindly, explain that a stage diet is a known trigger, and refer to a professional. Training can continue at maintenance calories with their agreement.
- **`low_energy_availability` flag, or a missed period**: pause the deficit and refer. A missed period is a medical sign, not a badge of leanness.
- **Any `stop` flag**: no hard training and no deficit until cleared.
- **`older_adult`, `post_surgery`, `active_injury`, `pregnancy`, `postpartum`**: the matching lens (`older-adults`, `post-knee-surgery`, `injury-prep`, `prenatal-postpartum`) sets the limits. A prep never runs during pregnancy or in the first 12 months postpartum.
- **No show date yet**: this is `hypertrophy` (building) or `fat-loss` (dieting) until there is a date.

The more conservative number always wins.

## Divisions at a glance

Federation rules and judging criteria vary. Ask the client to read their federation's rules for their division, including any height and weight caps.

| Division | What judges mostly reward | Training emphasis |
|---|---|---|
| Bodybuilding | Size, full conditioning, symmetry | Everything, including hamstrings and glutes for back poses |
| Classic physique | Size with an aesthetic shape, small waist | Shoulders, back, legs; often a weight cap by height |
| Men's physique | Upper body, V-taper, board shorts | Shoulders, lats, chest, abs; legs less judged |
| Bikini | Balanced, softer shape, glutes and shoulders | Glutes, side delts, light overall conditioning |
| Figure | Shoulder and back width, V-taper | Delts, lats, glutes |
| Wellness | Fuller lower body, glutes and thighs | Glutes, quads, hamstrings |

## Set the prep length from the show date

Work backward. Rate of loss is about **0.5–1% of bodyweight per week**, the same range as `fat-loss`. Slower is safer near the end.

1. Estimate the stage weight. Most first-timers need to get leaner than they think. Assume more to lose, not less.
2. Divide the loss by about 0.75% of bodyweight per week to get the diet weeks.
3. Add 2 to 4 buffer weeks for stalls, a diet break, or a peak week that needs a few days more.

| Starting point | Typical prep length |
|---|---|
| Already lean, experienced competitor | 16 weeks |
| Moderately lean, first show | 20–24 weeks |
| Further from stage condition | 24+ weeks, or move to a later show |

If the math needs faster than 1% a week, the honest answer is a later show. Crash diets cost muscle and look worse on stage.

## Train hard in the deficit

Intensity keeps the muscle. Volume is what you trim.

- **Keep the load.** Main lifts stay at RPE 7–9. Do not switch to light, high-rep "cutting" work.
- **Volume: 10–15 hard sets per muscle per week**, the deficit landmark in `training-standards.md`. Weak-point muscles for the division sit at the top. Others sit at the bottom.
- **Trim late.** In the last 4 to 6 weeks, cut sets before cutting load if recovery slips.
- **Swap risky lifts late in prep.** Heavy singles and max-effort work carry more injury risk when lean and tired. Machines and controlled sets do the job.
- **Deload every 4 to 6 weeks**, lined up with a diet break or refeed where possible.

## Cardio ramp

Start low so there is room to add. Steps first, then Zone 2, then a little more Zone 2.

| Prep phase | Daily steps | Zone 2 cardio | Intervals |
|---|---|---|---|
| Early (first third) | 8,000–10,000 | 0–2 x 20–30 min | 0–1 |
| Middle | 10,000–12,000 | 2–4 x 30 min | 0–1 |
| Late (last 6 to 8 weeks) | 10,000–12,000 | 3–5 x 30–45 min | 0 |

Add cardio only when fat loss stalls for 2 weeks at steady intake. Intervals stay at 1 a week at most, and go to zero late in prep; they cost leg recovery when food is low (`hiit-conditioning`).

## Refeeds and diet breaks

- **Refeed**: 1 to 2 days a week at about maintenance calories, with the extra coming from carbs. Start using them once the client is fairly lean or training quality drops.
- **Diet break**: 1 to 2 weeks at maintenance every 8 to 12 weeks of dieting, if the timeline allows. Plan one into a 20+ week prep.
- Both help training and mood. Neither is a cheat day; protein stays the same and the food is still planned.

## Posing practice

Posing is a skill and it is tiring. Judges see the posing, not the gym numbers.

| Weeks out | Posing practice |
|---|---|
| 16+ | 3 x 10 min a week; learn the mandatory poses and transitions |
| 12–16 | 4–5 x 15 min a week; film and review |
| 4–12 | Daily 15–20 min, including holding poses for 30–60 s |
| Last 4 | Daily full routine, plus a posing coach session if possible |

Schedule posing after lifting or on rest days. Holding poses for minutes at a time counts as work.

## Peak week, done conservatively

Most of the look is made in the 16 weeks before. Peak week cannot fix a prep that is behind. It can ruin one that is on track.

**Do:**
- Keep training light: lower sets, no new exercises, no leg day in the last 4 to 5 days.
- Make small carb changes only (see the meal planner section).
- Keep water and sodium at normal levels all week.
- Keep foods familiar. No new foods or supplements.

**Do not, and say plainly why:**
- **No diuretics.** They can cause dangerous drops in potassium and blood pressure, cramping, and fainting on stage. Competitors have died from them.
- **No water cutting or loading** beyond normal day-to-day intake. Cutting water flattens muscle and raises the risk of cramps and fainting.
- **No sodium cutting or loading.** It is unpredictable and often makes the look worse.

## Sample week (12 weeks out, men's physique)

**Mon, Upper (shoulders and back)**
- Seated DB shoulder press | 3 x 8 | RPE 8 | 2–3 min
- Lat pulldown | 3 x 10 | RPE 8 | 2 min
- Chest-supported row | 3 x 10 | RPE 8 | 2 min
- Lateral raise | 4 x 15 | RPE 9 | 60 s
- Rear delt fly | 3 x 15 | RPE 8 | 60 s
- Cable crunch | 3 x 12 | RPE 8 | 60 s

**Tue, Lower**
- Hack squat | 3 x 8 | RPE 8 | 2–3 min
- Romanian deadlift | 3 x 8 | RPE 7–8 | 2 min
- Leg curl | 3 x 12 | RPE 8 | 90 s
- Bulgarian split squat | 3 x 10 each | RPE 8 | 90 s
- Standing calf raise | 3 x 12 | RPE 8 | 60 s

**Wed, Zone 2 + posing**
- Incline walk | 30 min | Zone 2
- Posing | 15 min

**Thu, Upper (chest and arms)**
- Incline DB press | 3 x 8 | RPE 8 | 2–3 min
- Weighted pull-up | 3 x 6–8 | RPE 8 | 2–3 min
- Machine chest press | 3 x 10 | RPE 8 | 2 min
- Cable fly | 3 x 12 | RPE 8 | 90 s
- Cable curl and pushdown | 4 x 12 each | RPE 8–9 | 60 s
- Hanging leg raise | 3 x 12 | RPE 8 | 60 s

**Fri, Full body (weak points) + refeed**
- Machine shoulder press | 3 x 10 | RPE 8 | 2 min
- Push-up or dip | 3 x 12 | RPE 8 | 90 s
- Leg press | 3 x 12 | RPE 8 | 2 min
- Seated leg curl | 3 x 12 | RPE 8 | 90 s
- Cable row | 3 x 12 | RPE 8 | 90 s
- Lateral raise | 3 x 15 | RPE 9 | 60 s
- Incline DB curl and overhead extension | 3 x 12 each | RPE 8–9 | 60 s

Weekly hard sets: chest 12, back 15 or more, shoulders 10 or more, quads 12, hamstrings 12, glutes 9 plus compounds, arms 13 each, abs 9.

**Sat, Zone 2 + posing.** **Sun, Rest** (steps only).

## After the show: the reverse diet

The weeks after a show carry the highest risk of rebound eating and low mood. Plan them before the show.

- Raise calories right away by about 10–20%, then add about 100–150 kcal a week until near maintenance. Most clients reach maintenance in 4 to 8 weeks.
- Let bodyweight climb back toward a healthy off-season level. Stage condition is not meant to be held.
- Cut cardio back toward the `hypertrophy` minimum. Return to a normal training block.
- Check in on mood, sleep, and eating. Binge eating after a show is common. Name it ahead of time so it is not a shock.

## Mental health watch-outs

Flag and refer if you see: fear of specific foods, eating far below the plan, compulsive extra cardio, avoiding social meals for weeks, strong distress at small scale changes, a missed period, or bingeing that keeps returning. Add the `eating_disorder_risk` or `low_energy_availability` flag through check-in and pause the deficit.

## For the meal planner

Protein and fat floors come from `training-standards.md` and `nutrition-principles.md`.

| Phase | Calories | Protein | Fat | Carbs |
|---|---|---|---|---|
| Early prep | 15–20% below maintenance | 2.0–2.4 g/kg | 25–30% of calories | The rest |
| Mid and late prep | Adjust to hold 0.5–1% loss per week | 2.0–2.4 g/kg | Not below 20% of calories | The rest; keep most around training |
| Refeed day | About maintenance | Same as prep | Same grams as prep | Extra calories come from carbs |
| Diet break | Maintenance | 2.0–2.4 g/kg | 25–30% | The rest |
| Reverse diet | Up 10–20%, then +100–150 kcal a week | 1.6–2.2 g/kg | 25–30% | The rest |

**Peak week food changes:**
- Days 7 to 4 out: normal prep intake.
- Days 3 to 1 out: raise carbs by about 25–50% above the usual prep amount, using familiar, low-fibre carbs (rice, potatoes, oats, cream of rice). Keep protein steady and fat a little lower.
- Show day: small, familiar meals. A little extra carb before pre-judging is fine.
- Water and salt stay at normal daily amounts the whole week. No supplements the client has not used before.

Refer to a registered dietitian if the client has a medical condition or the prep needs clinical supervision.

## Communication and delivery

Three shared references in the plugin's `references/` folder (two levels up from this file) govern how every outcome from this skill reaches the client. Read them before writing the reply.

- `plain-english.md` is the house writing style: short sentences, everyday words, no em dashes, headlines that read as one plain phrase. It applies to chat, widgets, spreadsheets, and documents alike. If a `plain-english` skill is available in the session, load it too.
- `visual-aids.md` covers when a picture helps and which tool to use (widget, artifact, or inline markdown). For this skill, default to a prep timeline counting back from the show date, with the client's current week, diet breaks, and peak week marked.
- `output-formats.md` covers which delivery formats to offer and how. For this skill, offer the chat plan (default), the Excel tracker or Google Sheet with weekly bodyweight and cardio columns, and an Artifact dashboard for the prep. Deliver the chat version first, offer the options in one plain sentence, only offer formats whose tools exist in the session, and remember what the client picks.

## What this skill does NOT do

- Does not run a prep for anyone with an `eating_disorder_risk` flag; it refers
- Does not use diuretics, water cuts, water loading, or sodium manipulation
- Does not lose faster than about 1% of bodyweight per week to make a date
- Does not program an ordinary bodybuilding block with no show; that is `hypertrophy`
- Does not advise on performance-enhancing drugs
- Does not end at the show; the reverse diet is part of the plan
