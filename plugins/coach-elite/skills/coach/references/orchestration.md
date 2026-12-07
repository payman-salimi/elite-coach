# Orchestration contract

How the front door (`/coach-elite:coach`) runs every agent, and the one shape every launch and
every result takes. Every agent file points here.

## Contents

1. Routing rules
2. The launch block
3. The result packet
4. Passes
5. Approvals
6. Close-out
7. The block every agent carries

## 1. Routing rules

- The front door is the only caller. No agent launches another agent.
- Specialties are skills, never agents. A request for "a bodybuilding plan" goes to
  `coach-workout-planner`, which loads `hypertrophy`.
- Independent agents run in parallel: launch them in the same message. The workout planner and
  the meal planner are independent once the training days are fixed.
- Review agents run last: `coach-safety-review` (only with a safety flag), then
  `coach-quality-review` (always, on anything the user will read).
- When an agent returns `next_actions` that name another agent, the front door decides whether
  to run it now, offer it, or skip it. The agent never decides that.

## 2. The launch block

Every launch prompt starts with this block, in YAML, then one line saying what to do.

```yaml
run_id: ce-2026-12-04-a1        # ce-<date>-<short random>, unique per launch
agent: coach-workout-planner
pass: plan                     # plan | questions | record (section 4)
today: 2026-12-04
week:                          # the week being planned or reviewed
  start: 2026-12-07
  end: 2026-12-13
training_days: [Mon, Tue, Thu, Sat]
remember: true                 # the user said yes to remembering (memory.md)
user_folder: coach-elite/sam   # memory.md naming rule; only when remember is true and memory is in files
memory: connector              # connector | hub | files | none (memory.md, "Where memory lives")
hub_url: https://claude.ai/artifact/...   # the user's Coach Hub, when memory is there
profile: { ... }               # the full profile from memory (memory.md, "Profile")
preferences: { ... }           # units, cuisine, export format (memory.md, "Preferences")
decisions: [ ... ]             # standing decisions from memory (memory.md, "Decisions")
recent_history: [ ... ]        # last 4 weeks of plans and check-ins, newest first
safety_flags: [ ... ]          # from safety-flags.md; empty when none
adjustments: [ ... ]           # changes from a check-in, when this run follows one
inputs: { ... }                # the ask itself: answers, the log, a video path, a plan to review;
                               # for a check-in with the connector or a hub, week_log (memory.md);
                               # scheduled: true on the weekly run (weekly-loop.md)
```

Only pass what the agent needs. A form review needs the profile's injuries and the video, not
the meal history.

## 3. The result packet

Every agent ends its reply with one fenced YAML block in this shape, and nothing after it.

```yaml
status: done                   # done | needs_answers | blocked | partial
summary: "One plain sentence the front door can show the user."
deliverables:
  - kind: workout_plan         # workout_plan | meal_plan | grocery_list | recipe | macros |
                               # checkin_decision | form_review | profile | review
    title: "Your training week, Dec 7 to 13"
    body_markdown: |
      ...the user-facing content, in plain English...
    data: { ... }              # structured version: training, meals, grocery (week-data.md), tracker
    files: [coach-elite/sam/plans/2026-12-07-workout-tracker.xlsx]
questions:                     # only with status needs_answers
  - id: q1
    ask: "How many days a week can you train?"
    options: ["2", "3", "4", "5+"]
    why: "Sets the split."
memory_updates:                # proposed, never applied by the agent
  - section: history
    entry: { ... }
safety:                        # anything the reviewer or the user must see
  - level: stop                # stop | caution | note
    text: "PAR-Q question 2 was yes: chest pain. Medical clearance first."
next_actions:
  - action: "Check in on Sunday Dec 13"
    agent: coach-checkin
    when: 2026-12-13
```

`body_markdown` is the only text the user sees from an agent. Everything else is for the front
door.

## 4. Passes

| Pass | When | What the agent does |
|---|---|---|
| `plan` | The default | Does the work. If something essential is missing, returns `needs_answers` with the questions instead of guessing. |
| `questions` | Intake, or any time the front door wants to know what to ask | Returns only the questions, grouped, with no work done. |
| `record` | After the user answered | Uses the answers in `inputs.answers` and finishes the work. |

## 5. Approvals

| Change | Approval |
|---|---|
| First save of a profile | Ask once: "Want me to remember this so you never repeat it?" With the Elite Coach connector, add where it is saved and what the coach's owner sees (memory.md, **People** under the connector). Save only on yes, and store the answer as a preference. |
| Later memory updates (history, plan versions) | Saved automatically once the user said yes to remembering. Say it in one short line ("Saved to your history."). |
| Health details (injuries, conditions, pregnancy, medication) | Always shown back for a yes before they are saved, even when remembering is on. |
| A `stop` safety item | Blocks delivery of the plan. Show the safety message and the holding plan instead. |
| A `caution` safety item | Delivered with the plan, at the top, in plain words. |
| Writing files (trackers, exports) | Allowed in the working directory without asking. With a `user_folder` they go in `user_folder/plans/`; otherwise (memory in the connector or the Coach Hub, or `remember: false`) they go in the working directory, named `coach-elite-<week start>-<kind>`, and nothing is written to `coach-elite/` except a hub user's `coach-elite/hub.json` (the hub link only, memory.md). Anywhere else, ask first. |

## 6. Close-out

Every run ends with the next step pinned. In order of preference:

1. The missing plan: "Want me to build next week's meal prep to match?"
2. The next check-in, with a date: "Let's check in on Sunday, December 13."
3. An offer to put the check-in on a schedule, once per user, when memory is in the connector or
   the Coach Hub and the session can create scheduled tasks that outlast it (`weekly-loop.md`,
   section 1).
   Save `checkin_schedule` as soon as it is offered, so it is never offered twice.

Then log the run in history (`memory.md`). With the connector or a hub, if this run finished an
action in Up next (a check-in, a plan), save Up next again with what's left (`weekly-loop.md`,
section 6).

## 7. The block every agent carries

Every agent file has this section, near the top:

> **Contract.** You were launched by the Coach Elite front door. Read
> `${CLAUDE_PLUGIN_ROOT}/skills/coach/references/orchestration.md`, sections 2 to 4, before
> anything else. You never talk to the user, never ask the user anything directly, and never
> launch another agent. You never save memory: you propose `memory_updates`. When a skill you
> read says to hand off to another skill that another agent owns, put it in `next_actions`
> instead. Read skills by path only: never call the Skill tool for a Coach Elite skill (they are
> not model-invocable, and a call is refused). Where a skill says "invoke" another skill you own,
> read that skill's file and continue. End with the result packet and nothing after it.
