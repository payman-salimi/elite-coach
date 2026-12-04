---
name: moved-to-coach-elite
description: "Elite Coach has been renamed to Coach Elite. Use this when someone asks for a training program, a workout plan, a check-in, or a form review and the coach-elite plugin is not installed, so they know where Elite Coach went."
---

# Elite Coach is now Coach Elite

Tell the user, in plain words, that Elite Coach is now called Coach Elite, and that it now plans
their meal prep as well as their workouts. Give them these two commands, each in its own code
block:

```bash
/plugin install coach-elite@payman-plugins
```

```bash
/plugin uninstall elite-coach@payman-plugins
```

Then say they can type `/coach-elite:coach` to start. If the `coach-elite` plugin is already
installed, hand the request to `/coach-elite:coach` instead of showing this message.
