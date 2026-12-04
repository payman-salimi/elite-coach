---
name: hiit-conditioning
description: Programming specialty for interval training and conditioning. Use this whenever the client asks for HIIT, intervals, conditioning, a metcon, finishers, "get fitter", "improve my cardio", "build my engine", "get my wind back", "VO2max", Tabata, EMOM, sprints, or plays a sport that needs repeat sprints (hockey, soccer, basketball, rugby, racquet sports). Layered on top of program-design, this skill picks the interval format, work-to-rest ratio, and machine, and places 1 to 2 sessions around lifting days without hurting leg days. If the goal is a race or long-distance event, endurance-hybrid takes the lead and uses this skill only for its interval days. Beginners and older adults start with steady tempo work. A cardiac or PAR-Q stop flag without clearance means no intervals and no tempo work: walking and light mobility only.
disable-model-invocation: true
---

# HIIT and conditioning

Intervals are the most potent cardio tool and the most expensive one. A little goes a long way. Two hard sessions a week builds real fitness. A third mostly builds fatigue that shows up on leg day.

The job of this lens is to pick the right format for the goal, keep the dose honest, and protect the lifting.

## Before you start

Intervals push the heart hard on purpose. Check these first, in this order.

- **A `stop` flag ends the conversation about intensity.** `par_q_positive` or `cardiac_symptoms` without recorded clearance means no intervals at all. Walking and light mobility only, per the holding plan. Never override a `stop` flag because the client asks.
- **Older adults (60+)** follow `older-adults` first. Their interval dose is the mild bike version there (short hard bouts, long easy ones). Zone 5 work only with clearance and a solid base.
- **Heart rate medication** (`heart_rate_medication` note): use the talk test and RPE, never heart rate zones.
- **Pregnant or postpartum**: `prenatal-postpartum` sets the ceiling. Talk test intensity, no max efforts.
- **Injured or post-surgery**: `injury-prep` and `post-knee-surgery` choose the machine. Running and jumping usually wait. The bike or arm bike often works.
- **Games count.** A hard sport game or practice (hockey, soccer, basketball) counts toward the 2 hard sessions a week. Two games plus two interval sessions is too much.
- **Beginners** (under about 3 months of regular cardio) start with tempo work, not max intervals. See the ladder below.

When this lens and a safety lens disagree on a number, the more conservative number wins.

## Effort zones used here

All zones match `references/training-standards.md`.

| Zone | Feel | Approx. % max HR | Use in this lens |
|---|---|---|---|
| Zone 2 | Full sentences | 60–70% | Recovery between hard days, aerobic base |
| Zone 3 | A few words at a time, steady and uncomfortable | 70–80% | Tempo work, the beginner entry point |
| Zone 4 | Short phrases only | 80–90% | Long intervals (2 to 6 min) |
| Zone 5 | Cannot talk | 90%+ | Short intervals and sprints, sparingly |

## Pick the format by what you want to build

Work-to-rest ratio decides which energy system gets trained. Short, all-out bouts with long rest train speed and power. Longer bouts with shorter rest train the aerobic engine.

| Goal | Format | Work : rest | Effort | Example |
|---|---|---|---|---|
| Aerobic power (VO2max) | 4x4 Norwegian | 4 min : 3 min easy | Zone 4, about RPE 8 | 4 rounds, bike or incline treadmill |
| Aerobic power, shorter bouts | 30/30 | 1 : 1 | Zone 4 to 5 | 10 to 20 rounds of 30 s hard, 30 s easy |
| Repeat sprint ability (team sports) | Sprint intervals | 1 : 4 to 1 : 6 | Zone 5, near max | 6 to 10 x 10–15 s sprint, 60 s easy |
| Anaerobic capacity | Long sprints | 1 : 3 to 1 : 5 | Zone 5 | 4 to 6 x 30 s all-out, 2–3 min easy |
| Work capacity, short and dense | Tabata-style | 2 : 1 | Zone 5 | 8 x 20 s hard, 10 s rest (4 min total) |
| Pacing and steady work | EMOM | Work fills 30–45 s of each minute | Zone 3 to 4 | 12 to 20 min, a set number of reps each minute |
| General conditioning | Circuits | Set by the station | Zone 3 to 4 | 3 to 5 rounds of 4 to 5 stations |

A true Tabata at maximal effort is brutal. Most people who say "Tabata" mean 20/10 at a hard but repeatable pace. Program it that way unless the client is fit and experienced.

Keep circuits honest. Light loads, simple movements (kettlebell swing, sled push, step-up, push-up, row). Do not put heavy barbell lifts or high-skill lifts inside a timed circuit. Form fades fast when breathing is the limit.

## Pick the machine

The machine matters as much as the format. Running is high impact, and hard running intervals are the most likely to cost the next leg day.

| Machine | Impact | Leg fatigue | Best for |
|---|---|---|---|
| Air bike or stationary bike | None | Moderate (quads) | Default for most lifters, heavier clients, sore joints |
| Rower | None | Moderate (whole body) | Full-body conditioning, 30/30 and 4x4 |
| Sled push or drag | None | High on push, low on drag | Short sprints, no eccentric soreness |
| Ski erg or arm bike | None | Low | Lower-body injuries, protecting leg days |
| Incline treadmill walk or hike | Low | Low to moderate | 4x4 for beginners and heavier clients |
| Running (flat or hill) | High | High (eccentric) | Runners and team-sport athletes who need it |

Hill sprints are kinder than flat sprints. The slope shortens the stride and cuts the impact. Use them before flat sprints for anyone returning to running.

## Fit it around lifting

The cap from `training-standards.md` applies: **no more than 2 high-intensity interval sessions per week.** Beyond that they start to cost lifting recovery. Most lifters do best on 1.

Placement rules, in order of priority:

1. **Never the day before a heavy leg day.** Hard intervals, especially running, leave the legs flat for 24 to 48 hours.
2. **Best spot: after an upper-body session**, or on its own day after a rest day.
3. **Same day as legs is acceptable** if intervals come after the lift, or 4 to 6 hours later. Lift first unless conditioning is the priority.
4. **Use a non-running machine** when intervals sit near leg days.
5. **Keep a full rest day** somewhere in the week with no intervals.

In a fat-loss deficit, recovery shrinks. Drop to 1 interval session and lean on Zone 2 and steps. See `fat-loss`.

## The ladder for beginners and returners

Do not start anyone on max intervals. Climb the ladder and move up only when the current rung feels controlled for 2 weeks.

1. **Zone 2 base**: 2 x 20–30 min a week for 3 to 4 weeks.
2. **Tempo (Zone 3)**: 2 to 3 x 5 min steady with 2 min easy, once a week.
3. **Zone 4 intervals**: 4 to 6 x 1–2 min with equal easy time, on a bike or rower.
4. **Full formats**: 4x4, 30/30, then sprints for those who need them.

## Sample week

Upper/lower 4-day lifter, two interval sessions, intervals kept off the day before legs.

**Mon, Lower A**
- Lift as programmed by the main lens. No intervals.

**Tue, Upper A + intervals**
- Lift first.
- 4x4 Norwegian on the bike | 4 rounds of 4 min @ RPE 8 (Zone 4) | 3 min easy between | 5 min warm-up, 5 min cool-down

**Wed, Zone 2**
- Easy bike or walk | 30 min | Zone 2, full sentences

**Thu, Lower B**
- Lift as programmed. No intervals.

**Fri, Upper B + short finisher**
- Lift first.
- Rower 30/30 | 12 rounds of 30 s @ RPE 8–9 / 30 s easy | 5 min warm-up

**Sat, Rest or walk**

**Sun, Rest**

Total: 2 interval sessions, about 22 minutes of hard work for the week, none of it within 24 hours before a leg day.

## Progression across a block

Progress one thing at a time: rounds first, then work time, then effort or load. Keep the same format for the whole block so you can see the change.

| Week | 4x4 example | 30/30 example |
|---|---|---|
| 1 | 3 rounds @ RPE 7–8 | 10 rounds |
| 2 | 4 rounds @ RPE 8 | 12 rounds |
| 3 | 4 rounds, slightly higher watts or pace | 14 rounds |
| 4 | 5 rounds @ RPE 8 | 16 rounds |
| 5 | Deload: 2 to 3 rounds @ RPE 7 | 8 rounds |

Track average watts, pace or distance per round. A higher number at the same RPE is the clearest sign of fitness gain. The deload week lines up with the lifting deload.

## Communication and delivery

Three shared references in the plugin's `references/` folder (two levels up from this file) govern how every outcome from this skill reaches the client. Read them before writing the reply.

- `plain-english.md` is the house writing style: short sentences, everyday words, no em dashes, headlines that read as one plain phrase. It applies to chat, widgets, spreadsheets, and documents alike. If a `plain-english` skill is available in the session, load it too.
- `visual-aids.md` covers when a picture helps and which tool to use (widget, artifact, or inline markdown). For this skill, default to the weekly calendar grid with the interval sessions marked against the leg days.
- `output-formats.md` covers which delivery formats to offer and how. For this skill, offer the chat plan (default), the Excel tracker or Google Sheet with a column for watts or pace per round, and an Artifact page. Deliver the chat version first, offer the options in one plain sentence, only offer formats whose tools exist in the session, and remember what the client picks.

## What this skill does NOT do

- Does not program intervals for anyone with a `stop` flag, whatever they ask
- Does not exceed 2 high-intensity sessions per week
- Does not put hard running intervals the day before a heavy leg day
- Does not start beginners on max efforts; they climb the ladder
- Does not plan race training; that is `endurance-hybrid`
- Does not use circuits as a substitute for a real strength program
