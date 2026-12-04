---
name: moved-to-coach-elite
description: "Nutrition Coach has moved into Coach Elite. Use this when someone asks for a meal plan, meal prep, macros, a grocery list, or a recipe and the coach-elite plugin is not installed, so they know where the nutrition coach went."
---

# Nutrition Coach has moved

Tell the user, in plain words, that Nutrition Coach is now part of Coach Elite, which plans their
meal prep and their workouts together. Give them these two commands, each in its own code block:

```bash
/plugin install coach-elite@payman-plugins
```

```bash
/plugin uninstall nutrition-coach@payman-plugins
```

Then say they can type `/coach-elite:coach` to start. If the `coach-elite` plugin is already
installed, hand the request to `/coach-elite:coach` instead of showing this message.
