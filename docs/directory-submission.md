# Publishing Elite Coach

How to list the Elite Coach connector in Claude's connectors directory and the Coach Elite
plugin in Claude's plugin directory. Every field below is ready to paste. The owner does the
submitting: it needs a paid Claude plan (on Team or Enterprise, an Owner) and happens in the
developer portal at claude.ai/directory/manage.

The rules come from Claude's docs: [Submit a connector](https://claude.com/docs/connectors/building/submission),
[Publish to the directory](https://claude.com/docs/directory/publish),
[Submit your plugin](https://claude.com/docs/plugins/submit) and the
[Software Directory Policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy).
These notes match those pages as read on 2026-12-07. Field names, counts, addresses and the
review rules change: follow the portal's own wording on the day where it differs.

## Before you submit

All of these first. The directory scans the live server, and people will install it the day it
is listed.

1. **The connector is live and checked.** FamilyHub's `docs/COACH_CONNECT.md` is done through
   step 7: the guard is checked, the OAuth server is on, `npm run check:oauth-token` passed,
   `coach.chezwoody.com/mcp` answers, and Claude (web and Claude Code) connects.
2. **This repo's latest server is deployed**, so the tool annotations and the guides match
   what you submit. `https://coach.chezwoody.com/healthz` shows `"version":"0.2.0"` or later
   (raise `SERVER_VERSION` in `server/src/tools.ts` with every server change).
3. **The guide page is live.** FamilyHub's `/coach` page is merged and the landing site
   deployed, so `https://chezwoody.com/coach` loads (the server's sign-in metadata and its
   home page link to it), and the site is out of "opening soon" (FamilyHub's
   `docs/MARKETING_SITE.md`, When Elite Coach opens).
4. **Supabase is on a paid plan.** A free project pauses after a week without use, which takes
   the connector down for everyone.
5. **Decide who can use it.** While `coach.settings.access` is `invite`, anyone who finds the
   listing can connect but gets "This account isn't on the Elite Coach invite list yet". That
   is allowed (the listing says so under what users need), but a public listing usually means
   `update coach.settings set access = 'open';`. Your call; the copy below covers both.
6. **The repo is public** before the plugin listing goes live (it can stay private while the
   portal validates it, with the Claude GitHub App installed).
7. **A support inbox that is read.** `support@chezwoody.com` forwards through ImprovMX.

## The connector

Choose **MCP connector** in the portal.

### Connection

- URL: `https://coach.chezwoody.com/mcp`
- One URL for everyone (not "Multiple URLs").

### Listing

| Field | Text |
|---|---|
| Server name (100) | `Elite Coach` |
| One-liner (200) | `A coach for training and meals that plans your week, checks in weekly, and remembers your goals, injuries and progress in your Chezwoody account.` |
| URL slug (permanent) | `elite-coach` |
| Documentation URL | `https://chezwoody.com/coach` |
| Privacy policy URL | `https://chezwoody.com/privacy` |
| Support contact | `support@chezwoody.com` (and `https://chezwoody.com/support`) |
| Icon | `plugins/coach-elite/.claude-plugin/icon.png` (1024 px, square PNG) |
| Categories (1 to 5) | The portal's closest to health and fitness, and lifestyle |
| Company | Chezwoody, `https://chezwoody.com` |

**Description (2,000):**

```
Elite Coach is a personal coach for training and food. Tell it your goals, schedule, equipment, injuries and what you like to eat, once. Then every week it plans your workouts and a meal-prep plan with a grocery list, built around the same training days, and checks in to decide whether to push, hold or ease off.

It remembers you between conversations. Your profile, standing choices (like "no barbell squats for the left knee"), planned weeks, weigh-ins, logged sets and coaching history are kept in your Chezwoody account, so every chat picks up where the last one ended, in any Claude app.

What it covers: strength and muscle gain, fat loss, recomposition, conditioning and HIIT, powerlifting, running or cycling alongside lifting, home and minimal-equipment training, beginners, adults 60 and over, pregnancy and postpartum, and returning from knee surgery or common injuries. Meal plans can follow Mediterranean, Persian, Indian, Asian or Italian cooking, and vegetarian, halal or other patterns.

Safety first: it asks the standard pre-exercise health questions, and if an answer calls for it, it stops hard training until a doctor clears you. It gives general fitness and nutrition guidance, not medical advice, and it is for adults 18 and over.

Other people using Elite Coach can't see your notes; the owner's admin view shows only names and dates. Ask what it remembers at any time, or ask it to forget part or all of it.

You need a Chezwoody account to sign in. [While invite-only, add: Elite Coach is by invitation for now; sign in with the email you were invited with.]
```

### Use cases

- Primary use cases: weekly workout plans; weekly meal-prep plans with a grocery list; weekly
  check-ins that adjust the plan; remembering goals, injuries and progress between chats.
- What users need first: a Chezwoody account, aged 18 or over. While invite-only, an
  invitation to the email they sign in with.
- Reads, writes, or both: **both**. It reads its own guides and the person's notes, and saves
  notes, planned weeks, weigh-ins and logged sets. It deletes only when the person confirms.

Example prompts (the policy asks for at least three that work):

1. "Coach me. I want to get stronger and lose a little fat. I can train three days a week."
2. "Plan my week: Monday, Wednesday and Friday, 45 minutes, dumbbells at home."
3. "Make a meal-prep plan for the week, vegetarian, about 2,000 calories a day."
4. "Weekly check-in: I did all three sessions and weighed 71.4 kg this morning."
5. "What do you remember about me?"

### Data handling

- API: **ours**. The server runs on Google Cloud Run and keeps notes in Chezwoody's Supabase
  database, behind per-person database rules. No partner or third-party API.
- Personal health data: **yes**. Profiles can hold age, height, weight, injuries, health
  conditions, pregnancy and medications that the person chooses to share. Health details are
  shown back for a yes before they are saved.
- Sponsored content: **no**.
- What the server keeps: only what a tool call sends (a profile to save, a week to save) and
  the members list (name, joined, last visit). It never reads Claude's memory, chat history or
  files, and logs no conversation content (only an error's message and stack trace, never the request).

### Authentication

- Authentication requirement: **Always required**.
- Method: **OAuth with dynamic client registration**, served by Supabase's OAuth server.
  Nothing goes in the "OAuth client" card. Before submitting, check that
  `https://<ref>.supabase.co/.well-known/oauth-authorization-server/auth/v1` lists a
  `registration_endpoint` and `S256` under `code_challenge_methods_supported`; the directory
  needs both.
- Redirects: Claude's docs give `https://claude.ai/api/mcp/auth_callback` for Claude's apps and
  a loopback address for Claude Code. COACH_CONNECT.md step 7 checks both connect. The consent
  page shows no warning only for `claude.ai` and `claude.com`; loopback gets a warning that the
  app's name isn't checked, and anything else gets "This app isn't Claude".
- What the token can do: read and change the person's own Elite Coach notes. It reaches no
  household finance data, can't change the password, and can't become a portal session
  (checked by `npm run check:oauth-token`).
- Allowed link URIs: none (the server opens no links).

### Tools

They sync from the server. Each has a title and both hints:

| Tool | Read only | Destructive |
|---|---|---|
| `get_guide`, `get_memory`, `get_week`, `list_history` | yes | no |
| `add_decision`, `add_history` | no | no (they only add) |
| `save_profile`, `save_preferences`, `save_week`, `log_weigh_in`, `log_sets`, `set_next` | no | yes (can overwrite or remove saved data) |
| `remove_decision`, `forget` | no | yes |

`forget` runs only with `confirm: true`.

### Test & launch

The portal asks you to confirm you ran every tool. COACH_CONNECT.md step 7 only connects and
starts the intake, so also run this, in one new chat with the connector on, signed in with your
own account (or the test account). Each line should end with the tool named in brackets
succeeding; Claude shows tool calls as it makes them.

1. "Coach me." Answer the intake briefly and say yes to remembering (`get_memory`, `get_guide`,
   `save_profile`, `save_preferences`, `add_history`).
2. "Plan my week." (`save_week`, `add_history`, `set_next`)
3. "Show me this week's plan." (`get_week`)
4. "I did all of Monday's sets and bought the groceries." (`log_sets`)
5. "I weighed 72.1 kg this morning." (`log_weigh_in`)
6. "From now on, no barbell back squats." (`add_decision`)
7. "Actually, drop the rule about back squats." (`remove_decision`)
8. "What have we done so far?" (`list_history`)
9. "Clear my Up next list." (`set_next` with an empty list)
10. "Forget my weigh-ins." Say yes when asked (`forget`, one scope).
11. "Forget everything." Say yes when asked (`forget`, everything). Use the test account for
    this one, or run it last on your own.

Or call each tool with the MCP Inspector against `https://coach.chezwoody.com/mcp`.

### Compliance

The acknowledgements the portal listed on 2026-12-07, and why each holds:

- Directory guidelines: read the policy; the points above cover privacy, documentation,
  errors (tools answer in plain words, never "Internal Server Error") and annotations.
- First-party API usage: the server calls only our own database.
- Financial transactions: none. The coach sells and books nothing.
- AI media generation: none.
- Prompt injection: the server sends no hidden or encoded instructions, and loads nothing from
  outside sources. Tool descriptions say what each tool does, with a few plain pointers to the
  related tool or guide; the server instructions tell Claude how the tools fit together. The
  guides are our own text, served read-only.
- Conversation data collection: only what tool calls send; nothing from the rest of the chat.
- Public documentation: `https://chezwoody.com/coach`.

The coach touches health. The policy's high-risk rules ask for disclosure and a person in the
loop: the description, the guide and the coach itself say it isn't medical advice, it stops
and points to a doctor on warning signs, and nothing is saved or deleted without the person's
yes.

### Test account

The docs say Community listings don't need one and Verified review does, and that a reviewer
emails the company contact to ask (the policy itself says to provide one, so be ready either
way). Never put credentials in the portal. When asked:

1. Make a Chezwoody account for the reviewer with a new address you control (not a real
   person's), and sign in to the portal with it once.
2. From `server/`, write the sample data and run it in Supabase's SQL editor:
   ```sh
   npx tsx scripts/reviewer-sample.ts <reviewer email> > reviewer-sample.sql
   ```
   It invites the address and fills in a made-up profile, a standing decision, history,
   weigh-ins, Up next and one planned week starting this Monday, so every read tool has
   something to show. Run it again closer to the review if weeks have passed. It needs the
   account's email confirmed.
3. Send the reviewer the account's email address and how to sign in, by email. If the portal
   signs in by emailed link, set a password on the test account in Supabase (Authentication,
   Users) and send that instead, since the reviewer can't read the inbox; change it after the
   review.
4. Afterwards, delete the account (Supabase, Authentication, Users). Its notes go with it.

## The plugin

Submit it after the connector, from the same organization, so the two are paired.

1. Locally: `claude plugin validate ./plugins/coach-elite` (it passes, with no directory
   warnings).
2. Portal: **Plugin**, then:
   - Repository: `payman-salimi/elite-coach`
   - Plugin path: `plugins/coach-elite`
   - Branch: `main`
3. Listing details come from `plugin.json` (name, display name, description, icon, homepage,
   privacy policy) and the README.
4. Data handling:
   - Reads or stores personal data: **yes**, through the Elite Coach connector, or in the
     user's own Coach Hub or working directory when the connector isn't used.
   - Sends data to other services: **yes**, to `coach.chezwoody.com` when the connector is on.
   - Retention: while the account is active; deleted on request (privacy policy).
   - Intended for people under 18: **no**.
5. Compliance: contact `support@chezwoody.com` and the acknowledgements the portal lists.
6. Updates: GitHub push webhook (each push to `main` with a new version is checked again).

Raise `version` in `plugin.json` and `.claude-plugin/marketplace.json` with every release.

## After listing

- Point people to the directory instead of "Add custom connector" on the landing site,
  support and guide pages, and in the plugin README.
- Watch `support@chezwoody.com` and the portal for review messages. Escalations:
  mcp-review@anthropic.com.
