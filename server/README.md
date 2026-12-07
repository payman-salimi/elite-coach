# Elite Coach MCP server

Elite Coach as a remote MCP server, so it works as a Claude connector at
`https://coach.chezwoody.com/mcp`. To put it online, follow [DEPLOY.md](DEPLOY.md). The plan
behind it is in [`docs/chezwoody-platform-plan.md`](../docs/chezwoody-platform-plan.md).

## How it works

- **The method** comes from the coach-elite plugin in this repo. At build time,
  `scripts/bundle-guides.ts` turns every skill, skill reference, shared reference and agent
  brief into a guide topic (`guides.json`), and the `get_guide` tool serves them. Plugin paths
  inside the text become topic ids, so guides link to each other. Change the plugin, and the
  next deploy serves the change.
- **Server instructions** (`src/instructions.ts`) tell Claude how to run the method without the
  plugin's agents, and that memory lives in these tools.
- **Memory** is one row per document in `coach.documents`, with the same ids and kinds as the
  Coach Hub (`plugins/coach-elite/skills/coach/references/memory.md`). The database rules in
  `supabase/coach_schema.sql` keep each person to their own rows.
- **Sign-in.** Claude gets a Supabase access token through Supabase's OAuth server. The server
  verifies it on every request (cached for up to five minutes), then reads and writes as that
  person with the publishable key and their token, so the database rules apply. It holds no
  service key.
- **Stateless HTTP.** Each `POST /mcp` gets a fresh MCP server and answers in plain JSON, which
  Firebase Hosting can forward. `GET /mcp` answers 405.

## Tools

| Tool | Does | Hints |
|---|---|---|
| `get_guide` | One part of the method, or the topic list | read only |
| `get_memory` | Profile, preferences, decisions, recent history, latest week, weigh-ins, Up next | read only |
| `get_week` | One planned week and its ticks | read only |
| `list_history` | History entries, filtered by type | read only |
| `save_profile`, `save_preferences` | Merge or replace; a field sent as null is removed | write, destructive |
| `add_decision`, `add_history` | Append; need the person's local date | write, not destructive |
| `remove_decision` | Remove one decision by its text | delete, destructive |
| `save_week` | Checks the week (same rules as `build_week_page.py --check`), then saves | write, destructive |
| `log_weigh_in`, `log_sets`, `set_next` | Weigh-ins (local date), ticked sets and groceries, Up next | write, destructive |
| `forget` | Delete everything (with the members row) or one part, with `confirm: true`; works even after access is taken away | delete, destructive |

The members list (name, joined, last day used) is updated by the HTTP layer at most once an
hour per person, so the reading tools change nothing.

## Develop

```bash
cd server
npm ci
npm test            # tools end to end, guides, and the week checker against the Python one
npm run test:db     # the database rules, on a throwaway local Postgres
npm run typecheck
npm run build && npm start   # needs SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, PUBLIC_URL
```

`npm test` and `npm run dev` read the plugin folder directly, so plugin edits show at once;
the built image reads `guides.json`. `npm test` also compares `src/weekcheck.ts` with
`check()` in `plugins/coach-elite/skills/coach/scripts/build_week_page.py`, so it needs
`python3`. Change both together.

The Docker image builds from the repo root: `docker build -f server/Dockerfile .`
