# elite-coach

A personal Claude plugin marketplace by Payman Salimi. Hosts plugins I've built for my own use that I'm happy to share with friends, family, and anyone else who finds them useful.

## Plugins available

### coach-elite
Your personal coach for training and food. One coach runs your week: it learns your goals once, then builds a weekly workout plan and a weekly meal-prep plan with a grocery list, checks in every week to push, hold or deload, and reviews your lifting form from video. Specialist knowledge covers beginners, older adults, pregnancy and postpartum, knee surgery, common injuries, elite athletes, hypertrophy, fat loss, recomposition, HIIT and conditioning, physique show prep, powerlifting, running or cycling alongside lifting, home and minimal-equipment training, and Mediterranean, Persian, Indian, Asian and Italian cooking. Type `/coach-elite:coach` to start.

See `plugins/coach-elite/README.md` for details.

### elite-coach and nutrition-coach (removed)
Both were merged into coach-elite. If you had either installed, uninstall it and install coach-elite:

```bash
/plugin uninstall elite-coach@payman-plugins
```

```bash
/plugin uninstall nutrition-coach@payman-plugins
```

```bash
/plugin install coach-elite@payman-plugins
```

## How to install a plugin from this marketplace

In Claude Code or Cowork, add this marketplace to your settings:

```bash
/plugin marketplace add payman-salimi/elite-coach
```

Then install a plugin from it:

```bash
/plugin install coach-elite@payman-plugins
```

That's it. The plugin's skills become available in your sessions immediately.

To update later:

```bash
/plugin marketplace update payman-plugins
/plugin install coach-elite@payman-plugins
```

## Elite Coach as a Claude connector (in progress)

`server/` holds Elite Coach as a remote MCP server for `coach.chezwoody.com/mcp`, so it can be
added in Claude as a connector, without installing the plugin. It isn't online yet; see
`server/README.md` and `docs/chezwoody-platform-plan.md`.

## How sharing works

Each plugin in this marketplace contains the methodology only — no personal data, no meal plans, no health information. When you install a plugin, you run it against your own session, with your own data. Nothing about my use of these plugins is in the repo, and nothing about your use of them goes back to me.

## License

The plugins themselves are MIT-licensed. See each plugin's `LICENSING.md` for details on any third-party content (e.g., government publications) bundled as references.

## Author

Payman Salimi · personal projects, separate from any employer
