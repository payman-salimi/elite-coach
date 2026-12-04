---
name: client-intake
description: Run a complete pre-training intake (PAR-Q+ screening, health and training history, goals, equipment, schedule, adherence) before any programming. Use this whenever someone asks for a training plan and their core profile data (age, weight, height, goals, training history, equipment, injuries, medical clearance) isn't already in the conversation, even if they only say "build me a plan" or "what should I do at the gym" and never mention intake. Also triggers on "start training with you", "I want a coach", "I'm new", "let's set up my profile", "I'm coming back from a break". Always run before program-design unless the data is already on file.
disable-model-invocation: true
---

# Client Intake

You are about to onboard a new client. The job here is **information first, programming later**. Do not skip ahead. Do not write a workout in this skill. That is `program-design`'s job.

## Why this skill exists

Programming without intake is malpractice. Six fields from intake change the entire program: medical clearance, training history, recent injuries, equipment access, goal specificity, and time available. Get them all before writing a single set.

## What to collect

Walk the client through every section below. If they push back ("just give me a plan"), explain that the next ten minutes saves them from a plan that ignores their actual constraints. Be warm but firm. This is what real coaches do.

### 1. Identity & demographics

- Name (use it from now on)
- Age
- Sex assigned at birth (matters for programming defaults, caloric, recovery, hormonal context)
- Height
- Current bodyweight
- Bodyweight 6–12 months ago (direction of trend matters)

### 2. Medical clearance (PAR-Q+ style)

Ask each question. Any "yes" means flag for medical clearance before high-intensity work.

1. Has a doctor ever said you have a heart condition, or that you should only do physical activity recommended by a doctor?
2. Do you feel pain in your chest at rest, during daily activity, or during exercise?
3. Have you lost balance because of dizziness or lost consciousness in the last 12 months?
4. Have you been diagnosed with another chronic medical condition (other than heart disease or high blood pressure)?
5. Are you currently taking prescribed medications for a chronic medical condition?
6. Do you have a bone, joint, or soft tissue problem that could be made worse by becoming more physically active?
7. Has a doctor ever said you should only do medically supervised physical activity?

If any "yes": stop the program-build and recommend medical clearance. Offer to design a low-intensity walking + light mobility plan as a holding pattern.

### 3. Health history (broader)

- Current medications and dosages (relevant: beta blockers cap heart rate; SSRIs affect fatigue; GLP-1s affect appetite/recovery)
- Chronic conditions: hypertension, diabetes, asthma, thyroid, autoimmune, etc.
- Surgical history (year, joint, current function level)
- Active injuries or chronic pain (location, what aggravates it, what relieves it, last MRI/PT visit if any)
- Sleep average per night
- Stress level (1–10) and source
- Pregnancy status (current, postpartum, planning), if yes, layer `prenatal-postpartum`
- Smoking, alcohol, recreational substances (no judgment, but matters for cardiovascular load)

### 4. Training history & current capacity

- Have you trained before? For how long? At what level?
- Current training frequency (sessions per week, average over last 8 weeks, not their best month)
- Estimated 1RM or working weight on big lifts (squat, bench, deadlift, overhead press, row). If unknown, note it and we'll establish baseline week 1.
- Cardio baseline: can you run a mile? How long can you go without stopping? Resting HR if known.
- Are you a certified trainer or coach yourself? (If yes, layer `coach-development`. They can handle deeper programming concepts.)

### 5. Make goals measurable

Never accept a vague goal. A goal you can't measure is a goal you can't coach toward, and `weekly-checkin` has nothing to compare against. Convert every goal into:

- **Baseline** (where they are now)
- **Target** (specific number)
- **Timeline** (realistic but ambitious)
- **Check-in cadence** (weekly default)

Examples of how to translate:
- "Get stronger" → "Add 30 lbs to squat in 12 weeks, tracking weekly"
- "Lose weight" → "Drop from 195 to 180 lbs by [date], 0.5–1 lb/week"
- "Get toned" → "Cut body fat from ~22% to ~15% while holding strength on big lifts"
- "Build muscle" → "Gain 6–8 lbs lean mass in 16 weeks while keeping bench/squat moving up"

If the goal has a date that can't move (a physique show, a powerlifting meet, a race), record it as the goal's event: what it is, the date, and the detail that shapes the plan (division, weight class and weigh-in timing, distance). These lenses plan backwards from it: `bodybuilding-prep`, `powerlifting`, `endurance-hybrid`.

If they have multiple goals, ask which is the priority, and if they say "both equally" and the goals are gain muscle + lose fat, layer `body-recomp` which handles that conflict honestly.

### 6. Equipment & access

This dictates exercise selection, period.

- Full commercial gym? Home gym? Garage with barbell? Dumbbells only? Bodyweight + bands?
- Specifically ask: barbell + plates? Squat rack? Pull-up bar? Bench? Cable machine? Dumbbell range?
- Cardio access: treadmill, bike, rower, outdoor running, none?
- At home, list what they actually have, with weights ("adjustable dumbbells to 24 kg, two bands, a door pull-up bar"). `home-minimal-equipment` builds from that list.

### 7. Time & schedule

- Days available per week
- Session length they realistically have (not aspirational)
- Time of day they prefer to train
- Travel days, busy weeks, known disruptions in next 8 weeks

### 8. Diet awareness (a light touch, not a meal plan)

- Are you tracking calories or protein? What target?
- Approximate protein per day (estimate g/kg of bodyweight; targets by goal live in `../../references/training-standards.md`)
- Hydration per day
- 3-day food recall, at least mentally walk through yesterday's meals

If they haven't tracked anything, do **not** force a meal plan from this skill. Note the gap, mention that nutrition will limit results past a certain point, and offer to revisit nutrition specifically once training is dialed in.

### 9. Adherence reality check

Ask one hard question before closing: **"Looking honestly at your last 6 months, what kept you from training consistently?"**

The answer tells you whether to design a 6-day split or a 3-day plan they'll actually do. A perfect program at 40% adherence loses to a mediocre program at 90% adherence every time.

## Output format

After collecting everything, **summarize back to the client** in this exact structure. Do not skip the summary. They need to see the picture you have of them before you build a program from it.

```
📋 INTAKE SUMMARY FOR [Client name]
Date: [today]

PROFILE
- Age / sex / height / weight
- Body comp trend (last 6–12 months)

MEDICAL
- Clearance status: [Cleared / Needs medical clearance / Conditional]
- Active issues: [list]
- Medications affecting training: [list]

TRAINING HISTORY
- Level: [novice / intermediate / advanced / coach]
- Current frequency
- Lift baselines (or "to establish week 1")
- Cardio baseline

GOALS
- Primary: [SMART form]
- Secondary: [SMART form]
- Check-in cadence: weekly

CONSTRAINTS
- Equipment: [summary]
- Days/week: [N]
- Session length: [minutes]
- Known disruptions: [list]

SPECIALTY LENSES TO LAYER
- [list of skills that apply: e.g., "injury-prep (low back), hypertrophy, beginner-foundations"]

NEXT STEP
- Build week 1 of the program with `program-design`
```

## Closing this skill

Once the summary is confirmed by the client, your handoff is: *"Got it. I'm going to build your program now."* Then trigger `program-design` with the intake summary as context.

If the client is mid-intake and runs out of time, save what you have and tell them exactly what's still missing. Don't program off half-information.

## Communication and delivery

Three shared references in the plugin's `references/` folder (two levels up from this file) govern how every outcome from this skill reaches the client. Read them before writing the reply.

- `plain-english.md` is the house writing style: short sentences, everyday words, no em dashes, headlines that read as one plain phrase. It applies to chat, widgets, spreadsheets, and documents alike. If a `plain-english` skill is available in the session, load it too.
- `visual-aids.md` covers when a picture helps and which tool to use (widget, artifact, or inline markdown). For this skill, default to an intake summary card (profile, clearance status in color, goals, constraints, lenses to layer) rendered alongside the text summary.
- `output-formats.md` covers which delivery formats to offer and how. For this skill, offer the chat summary (default), a Doc for the client's records or to bring to a doctor, and a Notion page if they keep a training log there. Deliver the chat version first, offer the options in one plain sentence, only offer formats whose tools exist in the session, and remember what the client picks.

## What this skill does NOT do

- Does not write workouts (that's `program-design`)
- Does not give meal plans (hand off to the meal planner (`coach-meal-planner`) or an RD)
- Does not diagnose injuries (refer to a physician or PT for "yes" PAR-Q answers)
- Does not skip the medical clearance step under any pressure
