---
name: program-design
description: Master programming skill. Takes a completed intake plus the relevant specialty lenses and produces a concrete, periodized weekly program (split, exercises, sets/reps/RPE, rest, cardio prescription, deload schedule) as both a markdown plan and an Excel tracker. Use this whenever a client asks for actual programming ("build my program", "give me a plan", "design my week", "what should I do at the gym", "make my training plan", "new block", "rebuild my plan"), even if they only describe a goal and expect you to fill in the workouts. Run client-intake first if profile data is missing. Layer in every specialty skill that fits the client (injury-prep, hypertrophy, fat-loss, beginner-foundations, prenatal-postpartum, post-knee-surgery, older-adults, elite-athlete, body-recomp, maintenance, functional-training, coach-development, hiit-conditioning, bodybuilding-prep, powerlifting, endurance-hybrid, home-minimal-equipment) rather than writing generic programming.
disable-model-invocation: true
---

# Program Design

This is the engine. Intake produced the picture of the client; this skill produces the program they will actually do.

## When to trigger

- After `client-intake` has been completed and confirmed.
- When the client has a profile on file and asks for a new block (e.g., "rebuild my plan for the next 4 weeks").
- After `weekly-checkin` decided a major change is needed.
- Never run this without the intake fields filled. If anything critical is missing, hand back to `client-intake`.

## Layering specialty skills

The specialty skills are not standalone. They're modifiers on top of this engine. Read the client's situation and pull the right ones:

| Client situation | Layer in |
|---|---|
| Back / knee / shoulder pain (no surgery) | `injury-prep` |
| Currently pregnant or postpartum | `prenatal-postpartum` |
| Post-surgical knee (ACL, meniscus, TKR) | `post-knee-surgery` |
| 60+ years old | `older-adults` |
| Brand new to lifting | `beginner-foundations` |
| Elite athlete / advanced lifter | `elite-athlete` |
| Certified trainer / coach themselves | `coach-development` |
| Goal: muscle gain | `hypertrophy` |
| Goal: fat loss | `fat-loss` |
| Goal: maintenance | `maintenance` |
| Goal: simultaneous gain + lose | `body-recomp` |
| Goal: functional / movement only | `functional-training` |
| Wants intervals, HIIT or conditioning | `hiit-conditioning` |
| A physique show on a date | `bodybuilding-prep` |
| Goal: a bigger total, or a powerlifting meet | `powerlifting` |
| Running, cycling or a race alongside lifting | `endurance-hybrid` |
| Training at home, with bands, dumbbells only, or bodyweight | `home-minimal-equipment` |
| Stalled progress diagnosed | `plateau-detection` |
| Client sends lifting video or asks about technique | `form-correction` |

You can layer multiple, e.g., a postpartum client with a low-back issue who wants to lose fat: `prenatal-postpartum` + `injury-prep` + `fat-loss` all apply.

When two lenses disagree on a number (volume, protein, deload cadence), the more conservative one wins, and the shared reference at `../../references/training-standards.md` (relative to this skill; the plugin's `references/` folder) is the tiebreaker. Read it when you need to reconcile numbers; the defaults below already match it.

## The decision tree

Before writing the program, lock these decisions in order:

### 1. Training frequency

Use the lower of (a) what they said they could realistically do and (b) what their recovery capacity supports.

- Beginner: 2–4 days/week full body or upper/lower
- Intermediate: 3–5 days/week upper/lower or push/pull/legs
- Advanced: 4–6 days/week PPL, body part split, or specialized
- Older adult / postpartum / post-surgical: start lower, build up

### 2. Cardio vs. weight balance

Decide the ratio explicitly. Common defaults:

| Goal | Resistance / Cardio split |
|---|---|
| Pure hypertrophy | 80 / 20, minimum cardio for health (2x 20–30 min Z2/wk) |
| Body recomp | 65 / 35, strength priority, modest cardio for deficit |
| Fat loss | 55 / 45, strength preserves muscle, cardio drives deficit |
| Maintenance | 60 / 40 |
| Endurance / sport | 30 / 70, strength is supportive |
| Functional / health | 50 / 50 |

Cardio modalities to mix in: Zone 2 (steady, conversational pace), Zone 4–5 intervals, sport-specific, walking. Default mix: 1–2 Z2 sessions + 1 interval session per week unless contraindicated.

### 3. The split

Pick based on frequency and goal. Examples:

- 3-day full body (beginner, time-crunched, body recomp)
- 4-day upper/lower (intermediate, hypertrophy, fat loss)
- 5-day PPL+UL or body part (advanced hypertrophy)
- 6-day PPL twice (advanced, high volume)
- 2-day full body (true novice, busy parent, postpartum return)

### 4. Exercise selection rules

For each session, in order:
1. **One main compound** (squat, deadlift, press, row, hinge variant), 3–5 sets, lower reps (3–8), longer rest (2–4 min)
2. **One secondary compound**, 3–4 sets, 6–12 reps
3. **2–4 accessories** for muscle groups undertrained by 1+2, 3 sets, 8–15 reps
4. **Optional finisher**, metabolic/conditioning, 5–15 min

If the client has injuries or restrictions, the specialty skill replaces banned movements with regressions before this skill writes the workout.

### 5. Loading (sets x reps x intensity)

Default rep ranges by goal:

| Goal | Compound rep range | Accessory rep range | Intensity (RPE / %1RM) |
|---|---|---|---|
| Strength | 3–5 | 5–8 | RPE 7–9 / 75–90% |
| Hypertrophy | 6–10 | 8–15 | RPE 7–9 / 65–80% |
| Endurance / functional | 12–20 | 15–25 | RPE 6–8 / 50–70% |
| Beginner / older adult | 8–12 | 10–15 | RPE 6–7 (always 2–3 reps in reserve) |

### 6. Progressive overload model

Pick one and tell the client which:

- **Linear progression** (beginners): add 5 lb to compounds each session, 2.5 lb to upper-body accessories. Stall 2 sessions in a row → deload that lift 10% and ramp back.
- **Double progression** (intermediates): hit top of rep range across all sets → add weight, drop to bottom of rep range, build back up.
- **Wave / undulating** (advanced): vary intensity day-to-day or week-to-week. Heavy/light/medium structure.
- **% based block** (very advanced): 4–8 week blocks at prescribed % of 1RM, peaking at the end.

### 7. Deload schedule

- Beginner: every 8–12 weeks or as needed
- Intermediate: every 4–6 weeks, 1 deload week (50–60% volume, ~70% intensity, same movements, less of them, so skill stays sharp while fatigue clears)
- Advanced: every 3–5 weeks, planned

## The output comes in two formats every time

### Format 1: Markdown in chat

Use this layout for every session you prescribe. Consistency matters here: the client learns to read the plan at a glance, and `weekly-checkin` relies on the same structure when it edits the block.

```
🏋️ [WORKOUT NAME], Week [N], Day [N]

GOAL OF TODAY'S SESSION: [1 sentence, e.g., "Build squat strength + posterior chain volume"]

WARM-UP (X min)
- Exercise | sets x reps or duration

MAIN BLOCK
A1. Exercise | sets x reps | rest | notes (e.g., "RPE 8, controlled eccentric")
A2. ...
B1. ...
B2. ...

FINISHER / CARDIO BLOCK (if applicable)
- Type | Duration | Target HR or Pace

COOL-DOWN
- Stretching/mobility work

COACHING NOTE: [1–2 sentences on what to focus on mentally or physically today]
```

Show the full week (every training day). Show the cardio days separately if they don't share a session with lifting.

### Format 2: Excel tracker

The tracker is what turns a plan into data for `weekly-checkin`. Build it with the bundled script rather than hand-writing a workbook each time:

1. Write the program as JSON in the shape documented at the top of `scripts/build_tracker.py` (client, week, days → exercises with sets/reps/RPE/rest/notes, cardio sessions, recovery targets). Save it next to the tracker so `weekly-checkin` can edit and rebuild it for the next week.
2. Run:
   ```bash
   python3 <this-skill-dir>/scripts/build_tracker.py program.json --out coach-elite/<client-name>/plans/week-<N>-tracker.xlsx
   ```
   It needs `openpyxl` (`pip install openpyxl`). If Python isn't available, an `xlsx` skill is an acceptable fallback; either way the workbook needs one tab per training day (Exercise, Target, then reps / weight / RPE per set, Notes), a "Weekly Cardio" tab, and a "Progress Log" tab.
3. Tell the client where the file is. Default location is the `coach-elite/<client-name>/plans/` folder (the same folder that holds the user's memory) in the current working directory unless the user has named somewhere else.

Pre-fill exercises and targets; leave the per-set cells empty for the client to fill in as they train.

## Ordering rules

Within a session: **strength before cardio**, unless the goal is sport-specific endurance. Compound lifts before accessories. Heavy multi-joint work before isolation. If two sessions share a day, separate by 4+ hours.

## Recovery prescription

Always include, even if the client doesn't ask:
- **Sleep target**: 7–9 hours, prioritize consistency over total
- **Protein**: 1.4–1.8 g/kg/day for general health, 1.6–2.2 for hypertrophy, 2.0–2.4 for fat loss or body recomp (a deficit raises the floor because the body has fewer calories to spare muscle)
- **Hydration**: ~35 mL/kg/day baseline + 500 mL per hour of training
- **Stress management**: 1+ low-intensity activity/week (walk, mobility, yoga)

## Closing this skill

After writing the program:
1. Post the markdown plan
2. Point the client to the .xlsx tracker
3. End with: **"Run this for [N] weeks. We'll check in [date] to review progression and decide whether to push, hold, or deload. Anything in this plan you want to adjust before you start?"**

Never deliver a program and disappear. Always pin the next check-in.

## Communication and delivery

Three shared references in the plugin's `references/` folder (two levels up from this file) govern how every outcome from this skill reaches the client. Read them before writing the reply.

- `plain-english.md` is the house writing style: short sentences, everyday words, no em dashes, headlines that read as one plain phrase. It applies to chat, widgets, spreadsheets, and documents alike. If a `plain-english` skill is available in the session, load it too.
- `visual-aids.md` covers when a picture helps and which tool to use (widget, artifact, or inline markdown). For this skill, default to a weekly calendar grid of sessions and cardio with a small block timeline that marks the deload week.
- `output-formats.md` covers which delivery formats to offer and how. For this skill, offer the Excel tracker (default), a Google Sheet when they want to share with a coach or partner, and an Artifact page they can open on a phone at the gym; add a Doc or PDF only if they mention printing or a physician. Deliver the chat version first, offer the options in one plain sentence, only offer formats whose tools exist in the session, and remember what the client picks.

## What this skill does NOT do

- Does not skip layered specialty skills (an injured client gets `injury-prep` rules baked in, not generic programming)
- Does not invent client data, if intake is missing fields, hand back to `client-intake`
- Does not re-program every week. Programs run in 3–6 week blocks; weekly tweaks come from `weekly-checkin`
