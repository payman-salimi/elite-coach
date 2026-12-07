# The weekly loop

How Coach Elite runs the week on its own: one scheduled run on check-in day that reads the week,
asks only what it can't see, and then builds next week's plans once the user answers. Read this
for `/coach-elite:coach schedule`, `/coach-elite:coach weekly`, and the close-out offer
(orchestration.md, section 6).

## Contents

1. The offer
2. Setting it up
3. The scheduled run
4. After the user answers
5. Changing or stopping it
6. Up next
7. Rules

## 1. The offer

Offer the weekly check-in once per user, when all of these are true:

- Memory is in the Elite Coach connector or a Coach Hub. A scheduled run starts in a fresh
  session that can't see files or this conversation, so with files or `remember: false` there
  is nothing for it to read and nowhere to keep the schedule. Don't offer it; if the user asks,
  say it needs their coaching saved with the Elite Coach connector or in a Coach Hub.
- The user has a profile and has had at least one week planned.
- `preferences.checkin_schedule` is missing. Any status there (`offered`, `on`, `declined`,
  `off`) means it was already offered.
- The session can create scheduled tasks that outlast this conversation (section 2).

Offer it in one line at the close-out, for example: "Want me to check in with you every Sunday
at 5 pm? I'll look at what you ticked, ask a few quick questions, and build next week from your
answers." Save `status: offered` straight away, or `declined` on a no. Either way it is never
offered again; the user can still ask for it.

## 2. Setting it up

1. **Day and time.** Default to the week's check-in day (`week.checkin` in the week data, usually
   Sunday) at 5 pm in the user's time zone. Ask in one question with these as the defaults. If
   the time zone isn't known, ask for the city.
2. **The tool.** Use the scheduling tool the session has. It must start a run on its own each
   week and keep working after this conversation ends, such as scheduled tasks in the Claude app.
   A schedule that ends with this session is not a weekly check-in: don't offer it, and say the
   user can set it up from the Claude app instead.
   Each run must also reach the user's memory. When the tool takes a list of connectors for its
   runs, include the Elite Coach connector, or for a hub the one that holds the artifact tools
   this session used. The connector this plugin adds in Claude Code is not one the Claude app's
   scheduled tasks can use: if the user hasn't added Elite Coach
   (`https://coach.chezwoody.com/mcp`) in Claude's settings, Connectors, tell them to, first. If the tool says its runs will have no connectors, or can't reach that
   memory, don't confirm the check-in: tell the user it can't read their coaching yet and how
   to fix it, or delete the task.
3. **Create it** as a weekly task:
   - Name: `Coach Elite weekly check-in`.
   - Time: the chosen day and time in the user's time zone. When the tool asks for times off
     the hour, move a time on the hour or half hour a few minutes earlier (5:00 pm becomes
     4:52 pm), but never across midnight: leave 12:00 am as it is. Tell the user the exact time.
   - If the tool takes only UTC, convert the time and tell the user it moves by an hour when
     the clocks change, so they can ask you to adjust it.
   - Each run starts fresh, so the prompt must stand alone. With the connector, so it works with
     or without the plugin:
     `Coach Elite weekly check-in. Use the Elite Coach connector: read get_guide "coach/weekly-loop" and follow section 3.`
     With a hub: `Coach Elite weekly check-in. Run /coach-elite:coach weekly. My Coach Hub: <hub_url>.`
   - Nothing about the user's health, goals, weight or plans goes in the name or the prompt.
4. **Save** in preferences:

   ```yaml
   checkin_schedule:
     status: on                    # offered | on | declined | off
     day: Sun
     time: "16:52"                 # 24-hour, in time_zone
     time_zone: America/Toronto
     task_id: trig_01ab...         # whatever id the tool returned, to change or stop it
   ```

   Write `day` as `Mon` to `Sun` and `time` as 24-hour `HH:MM`, exactly as the tool was set
   (after any move earlier), so Up next shows the real time.

5. **Confirm** in one line: "Done. I'll check in every Sunday at 4:52 pm, starting December 13."

## 3. The scheduled run

`/coach-elite:coach weekly` is the scheduled run. Nobody may be watching, so it does everything
it can without the user, then asks once.

1. **Load memory** (memory.md). If there is no memory or profile, reply in one line that Coach
   Elite can't find the user's coaching and how to fix it (sign in to the Elite Coach connector
   in Claude's settings, open the hub link, or run `/coach-elite:coach`), and stop.
2. **Work out the day and the week.** The session's clock is usually UTC, so take `today` in
   `checkin_schedule.time_zone`, and pass that `today` to every agent. The week under review is
   the planned week (`week-<start>`) whose `checkin` date is today, or failing that the most
   recent one whose `checkin` date has passed.
3. **Read that week.** Its ticks and the weigh-ins from its first day to today, as `week_log`
   (memory.md, **Week log for check-ins**).
4. **Rank next actions.** Launch `coach-orchestrator` with `inputs.week_log` and
   `inputs.scheduled: true`. Save its actions as Up next (section 6).
5. **The check-in is due** when history has no `checkin` entry for the week under review. Then
   launch `coach-checkin` with `pass: questions` and `inputs.week_log`. It returns a short
   summary of what the log shows and only the questions the log can't answer. An earlier week
   that was missed is not asked about again: mention it in one line at most.
6. **Post one message**, in plain English, and stop:
   - one line on the week from the log ("You ticked 4 of 4 sessions, 52 of 58 sets, and your
     weight is down 0.4 kg since Monday."). With the connector, when nothing was logged, leave
     the ticks out and ask how many sessions they did instead,
   - the questions, all in one round, with the answer options when they are choices,
   - one line on what happens next ("Answer when you're ready and I'll build next week from it.").
7. **If the check-in isn't due** (it was done earlier, or no planned week has reached its
   check-in day), post the orchestrator's top action in one line, or that the user is set for
   the week.

The scheduled run never builds a plan before the user answers, and never sends a second message
in the same run.

## 4. After the user answers

Their reply, in the same conversation, continues **Weekly check-in** in the front door:
`coach-checkin` with `pass: record` and the answers plus `week_log`, then **Plan the week** with
its adjustments, then delivery (the front door's **The week page**). A `stop` safety item from the check-in ends the flow
with the safety message, as always.

If they don't answer, nothing else happens that week. The next run reviews the newer week and
notes the missed one in a line.

## 5. Changing or stopping it

| The user says | Do |
|---|---|
| "Move my check-in to Saturday", "make it 8 am" | Update the task with the tool, then `checkin_schedule`. Confirm the new day and time. |
| "Stop my check-ins", "no more reminders" | Delete or turn off the task, set `status: off`. Confirm in one line. |
| "Start my check-ins again" | Set it up again (section 2). |
| "Forget me" | Delete the task first, then the data (memory.md, **Forget**). |

If the tool can't find the task (it was deleted elsewhere), say so, set `status: off`, and offer
to set it up again.

## 6. Up next

Whenever the orchestrator runs and memory is in the connector or a hub, save its actions as Up
next: `set_next` with the connector, or the `data/users/<id>/next` document in a hub (one
document, replaced each time). Leave out an action this session
can't do, such as the schedule offer when it can't create lasting tasks.

```yaml
kind: next
made_at: 2026-12-13T21:52:00Z
week_start: 2026-12-14            # the week these actions are for
items:                            # up to 3, in order (the connector takes up to 5)
  - action: "Answer this week's check-in"
    why: "Your Sunday check-in is ready."
    when: 2026-12-13
```

Keep it current: at the close-out of any run that finishes one of these actions (a check-in
recorded, a plan delivered), write `next` again with what's left and a new `made_at`, or delete
it when nothing is left (`set_next` with an empty list). Otherwise Up next keeps showing work that
is already done.

With the connector, the input is `week_start` and `items`; `kind` and `made_at` are set by the
server. There is no box to show them: give them when the user asks what's next.

The hub shows them in an **Up next** box under the week board, with the weekly check-in time
from `checkin_schedule` when it is on. Keep `action` and `why` short and free of health details:
the box is on the user's own private page, but they may open it with someone looking over their
shoulder.

## 7. Rules

- One scheduled task per user. Before creating one, check `checkin_schedule`: never make a
  second.
- Each person in a shared hub sets up their own check-in. Never create one for someone else.
- The task's name and prompt hold no coaching details (sharing.md, section 8).
- The scheduled run asks once and stops. It never plans on assumptions and never nags.
