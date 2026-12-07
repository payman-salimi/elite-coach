# Changelog

## 2.0.1 (2026-12-07)

Ready for Claude's plugin directory.

- A listing icon, the display name Coach Elite, and links to the guide and privacy policy.
- The Dietary Guidelines PDF is no longer bundled; the nutrition summary links to the official
  guidelines instead.

## 2.0.0 (2026-12-07)

Coach Elite can now keep your coaching in your Chezwoody account through the Elite Coach
connector, so it follows you to every Claude app and every session.

- **The Elite Coach connector.** The plugin adds it at `https://coach.chezwoody.com/mcp`. Sign in
  with your Chezwoody account when Claude asks. Your profile, history, standing choices, weeks,
  weigh-ins, logged sets and Up next are saved there.
- **Memory order.** The connector first, then a Coach Hub, then files, then the conversation.
  One person's memory is never split across them.
- **Moving over.** If you already have a hub or files, Coach Elite finds them, offers once to
  copy everything to your account, checks the copy, and asks before deleting your old folder.
  It never deletes a hub page.
- **Week pages with the connector.** Each week is its own page. Ticks there stay in your
  browser, so tell Coach Elite what you did and it logs the sets and your weight.
- **Scheduled check-ins** work with the connector as well as a hub. Add Elite Coach in Claude's
  settings, Connectors, so scheduled runs can reach it.
- **Access.** The connector is invite-only for now. Without access, or without signing in,
  Coach Elite says so once and works as 1.0 does.

## 1.0.0 (2026-12-04)

The first full release. Coach Elite is one coach for training and food that runs your week.

### What you get

- **One front door, `/coach-elite:coach`.** You talk to it; it runs a small team of agents
  for intake, workouts, meals, check-ins, form review, a safety review and a quality review.
- **Two plans every week**, built around the same training days: a workout plan with a tracker,
  and a meal-prep plan with a prep-day schedule, how long each dish keeps, and a grocery list.
- **Your week as a page**, with a week board, ticks for sets and groceries, a weight chart, and
  Excel and PDF downloads.
- **Memory in your Coach Hub**, a private page on claude.ai that keeps your profile, history,
  standing choices, weeks, ticks and weigh-ins. Files in your working directory when the hub
  isn't available.
- **Sharing.** Invite people in your organization to your hub. Each person's coaching stays
  private to them, the hub's owner included; the owner sees only names, join dates and last
  visits.
- **A weekly check-in on a schedule.** On check-in day Coach Elite reads what you ticked, asks
  only what it can't see, and builds next week from your answers. Your hub shows Up next.
- **Specialist knowledge** as lenses the planners load when they fit: beginners, older adults,
  pregnancy and postpartum, knee surgery, injuries, elite athletes, trainers, hypertrophy, fat
  loss, recomposition, maintenance, functional training, HIIT and conditioning, physique show
  prep, powerlifting, running or cycling alongside lifting, home and minimal equipment, and
  Mediterranean, Persian, Indian, Asian and Italian cooking, quick meals and family households.
- **Safety first.** A health screen at intake. Chest pain or a positive screen without
  clearance means no hard training, only a holding plan, until a doctor clears it. Coach Elite
  is for adults: someone under 18 is pointed to a qualified coach or their family doctor.

### Changed since the earlier plugins

- `elite-coach` and `nutrition-coach` are merged into `coach-elite` and removed from the
  marketplace. Uninstall them and install `coach-elite@payman-plugins`.

### Built in phases

| Version | What came in |
|---|---|
| 0.3 | The front door, 8 agents, safety flags, memory in files; then the week page, Excel and PDF exports, chat widgets |
| 0.4 | The Coach Hub as memory |
| 0.5 | Sharing, the admin role and privacy rules |
| 0.6 | The scheduled weekly check-in and Up next |
| 0.7 | Five new lenses and a dated event on the goal |
| 1.0 | Evals that run with `claude plugin eval`, the old plugins removed, this changelog |
