# Chezwoody platform plan

Planned 2026-12-06. This puts Elite Coach on Chezwoody's own servers, so it works as a Claude
connector at `coach.chezwoody.com/mcp` and can be listed in Claude's directory.

## Addresses when we're done

| Address | What it serves | Runs on | Code |
|---|---|---|---|
| `chezwoody.com`, `www` | Marketing landing page, privacy policy, terms, support | Firebase Hosting | FamilyHub repo, `marketing/` |
| `portal.chezwoody.com` | FamilyHub, the household finance app | Firebase App Hosting, backend `familyhub` | FamilyHub repo |
| `portal.chezwoody.com/oauth/consent` | "Allow Claude to use Elite Coach?" page | Same app | FamilyHub repo |
| `coach.chezwoody.com` | Coach info page | Firebase Hosting, site for the coach | elite-coach repo, `server/hosting/` |
| `coach.chezwoody.com/mcp` | The MCP server | Cloud Run, us-central1; Hosting forwards `/mcp` to it | elite-coach repo, `server/` |

Everything sits in the existing GCP project `chezwoody-familyhub-8f39`. DNS stays on GoDaddy; the
owner adds the records Firebase shows.

As of 2026-12-07, `chezwoody.com` still serves FamilyHub from App Hosting and `www` redirects to
it. `portal` and `coach` have no DNS records yet.

## Accounts and sign-in

- **One Supabase project**, FamilyHub's (decided 2026-12-06). One Chezwoody account works for the
  portal and the coach, which suits adding the coach into Chezwoody later.
- **Supabase is the OAuth server** for the connector (its OAuth 2.1 server, in beta). Claude
  finds it from the server's protected resource metadata, registers itself (dynamic client
  registration), and sends the person to the consent page.
- **The consent page lives in the portal.** Supabase builds the consent address from the
  project's Site URL plus the Authorization Path, and the Site URL is the portal's. So the page
  is `portal.chezwoody.com/oauth/consent`, and someone already signed in to the portal only has
  to press Allow.
- **The server checks every request.** It verifies the Supabase access token, then reads and
  writes as that person, so the database rules decide what they can touch. It holds no
  service key.

### Security work this needs in FamilyHub

Supabase gives an OAuth access token the same database access as a normal sign-in. A token
issued to Claude for the coach could therefore read finance tables through Supabase's API, and
so could any other app a person approves. Before the OAuth server is turned on:

1. Every FamilyHub table rule (and storage rule) adds `(auth.jwt() ->> 'client_id') is null`,
   so OAuth tokens can't reach finance data or receipts. One FamilyHub migration, with tests.
2. The coach tables do the opposite: they accept the person's own rows from any token, because
   the consent page is what stands between a client and the coach data.
3. So the consent page must be honest about who is asking. Dynamic registration lets anyone
   register a client with any name, so the page shows the client's name **and the host it
   will send the person back to**, says plainly that it can read and change their coaching
   notes, and warns when that host isn't Claude's (`claude.ai` or `claude.com`). Never a fixed
   "Allow Claude?" screen.
4. "Confirm email" stays on in Supabase: the invite list trusts confirmed emails only.

## Coach data

Schema `coach`, in FamilyHub's project (`server/supabase/coach_schema.sql`, copied into
FamilyHub's migrations so that repo stays the one owner of the database's history).

- `coach.documents`: one row per memory document, keyed by person and document id, with `kind`
  and `data`. Same ids and kinds as the Coach Hub (`profile`, `preferences`, `decisions`,
  `h-<date>-<name>`, `week-<start>`, `log-<start>`, `weigh-<date>`, `next`), so the plugin's
  memory rules don't change and hub data can be copied across.
- `coach.invites`: emails allowed in while access is invite-only.
- `coach.admins`: who can manage invites and see the People list.
- `coach.members`: name, joined day, last day used. Only admins read it, matching the Phase 4
  rule that the admin never sees anyone's health details.
- Access mode is a row in `coach.settings`: `invite` or `open`. It stays `invite` when the
  connector is listed (decided 2026-12-07).
- `coach.forget()` erases a person's rows (and, for everything, their members row) even after
  they lose access.

The schema must be added to Supabase's exposed API schemas.

## The server

- Node 22 and TypeScript, the official MCP SDK, Streamable HTTP without sessions, answering in
  plain JSON (Firebase Hosting buffers responses, so no event streams).
- Server instructions carry the coach's core rules; the tools carry the rest.
- 14 tools, each with a title and all four hints (a test pins the list):
  - `get_guide`: the coach's method for any specialty, from the plugin's skills and references,
    bundled at build time.
  - `get_memory`, `get_week`, `list_history`: read only.
  - `add_decision`, `add_history`: write, but only add.
  - `save_profile`, `save_preferences`, `save_week`, `log_weigh_in`, `log_sets`, `set_next`:
    write, and marked destructive because they can overwrite or remove saved data.
  - `remove_decision`, and `forget` with a confirm flag: delete.
- `GET /.well-known/oauth-protected-resource/mcp` tells Claude where to sign in; a request with
  no valid token gets a 401 that points there.
- Later: the week page shown inside Claude's chat (MCP Apps), and week pages in connector mode
  that save ticks through the artifact `mcp` capability. Today those ticks stay in the browser,
  and the coach records what the person reports with `log_sets`.

## Phases

1. **MCP server** in this repo, with tests. Nothing needed from the owner until deploy.
2. **FamilyHub to `portal.chezwoody.com`**: attach the domain to App Hosting, change
   `familyhub-site-url`, update Supabase's Site URL and redirect list, roll out, test sign-in.
   Links sent before the switch stop working; people request a new one.
3. **Landing page on `chezwoody.com`**, with privacy, terms and support. Old app paths
   (`/login`, `/expenses`, ...) redirect to the portal.
4. **Connect the coach**: FamilyHub migration (the security rules above and the coach schema),
   consent page, turn on the OAuth server and dynamic registration, deploy the server, attach
   `coach.chezwoody.com`, add the connector in claude.ai and test. The Supabase steps are in
   FamilyHub's `docs/COACH_CONNECT.md`; the server's are in `server/DEPLOY.md`.
5. **coach-elite 2.0**: the plugin points at the connector and keeps memory there; without it,
   it works as 1.0 does.
6. **Publish**: connectors directory (needs the privacy policy, terms, support contact, a test
   account, tool annotations) and the plugin marketplace. The fields, answers and steps are in
   [directory-submission.md](directory-submission.md).

## Owner's manual steps

- GoDaddy: records for `portal`, `coach` and the root domain, as Firebase shows them.
- GCP: one-time commands that let GitHub Actions deploy without key files (Workload Identity
  Federation). No keys pass through chat.
- Supabase: Site URL and redirects, exposed schema, OAuth server, dynamic registration.
- Directory submissions.

## Cost

Cloud Run with no minimum instances and Firebase Hosting both cost nothing at this traffic.
Supabase stays on whatever plan FamilyHub's project uses; a free project pauses after a week
without use, which would break a public connector, so a public listing needs a paid plan.
