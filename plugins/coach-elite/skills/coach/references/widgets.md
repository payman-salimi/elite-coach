# Widgets

Small visuals that go **in the chat**, next to the words, to make one idea land. The plan page
holds the full week; a widget shows one thing. Read `${CLAUDE_PLUGIN_ROOT}/references/visual-aids.md`
for when a visual helps and which tool to use. This file is the catalogue: what each widget
shows, when to use it, and how it looks on each surface.

One widget per reply. Every widget has a one-sentence mention in the text ("The grid below shows
your week"). Colours keep the plan page's meaning: green for protein and on track, amber for
carbs and watch, tomato for training sessions, red only for stop.

## The catalogue

| Widget | Shows | Use it when |
|---|---|---|
| Week strip | Seven days, the session or rest on each, prep day and check-in marked | Delivering or changing a week; answering "what's on this week" |
| Macro split | Protein, carbs and fat as one bar or donut, with grams and the calorie total | Setting or changing macros; explaining training-day versus rest-day food |
| Day plate | One day's meals with calories and protein, and the day's total against the target | "What do I eat on Tuesday"; swapping a meal |
| Effort scale | RPE 6 to 10 with "reps left in the tank" under each, today's target marked | Explaining how hard a set should feel; a first-week user |
| Trend line | Body weight or a lift over time, the goal line, this week marked | Check-ins; "am I on track" |
| Block timeline | The weeks of the block, the current week filled, the lighter week marked | Starting a block; "when is my deload" |
| Decision card | The check-in call (push, hold, regress or deload) with the one-line reason | Every check-in |
| Prep timeline | Prep-day steps with hanging clock times | Prep questions; "how do I prep this" |

## How to draw them

Use the first option the session has.

1. **An inline widget tool** (for example `show_widget`). Draw with simple shapes in the plan
   page's colours. Keep text at 13px or larger. No more than one chart per widget.
2. **The plan page.** If the user has a week page already, point to the right tab ("Your
   Meals tab shows Tuesday") instead of drawing a second copy.
3. **Markdown**, which works everywhere:

Week strip:

```
| Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|
| Upper A | Lower A | Rest, prep 35 min | Upper B | Rest | Lower B | Rest, check-in |
```

Macro split (bars of 20 characters, one block per 5% of calories):

```
Protein  ███████       145 g  (34%)
Carbs    ████████      180 g  (42%)
Fat      █████          45 g  (24%)
Total    1,705 kcal on training days
```

Effort scale:

```
RPE  6     7     8     9     10
     4     3     2     1     0    reps left in the tank
           ▲ this week
```

Decision card:

```
Push. Add 2.5 kg to bench and squat next week.
Why: every set hit the top of the range at RPE 7.
```

Trend line and block timeline: a Mermaid `xychart-beta` or `timeline` block where Mermaid
renders, otherwise a two-row table of dates and values.

## Rules

- Draw only data the user gave or the plan holds. Estimated values say "about".
- Follow `${CLAUDE_PLUGIN_ROOT}/references/plain-english.md` inside the widget: sentence case,
  no em dashes, everyday words.
- A widget never replaces the plan page. After a new week, the page link is the main delivery
  and a week strip in chat is the preview.
