# Putting Elite Coach online

This is the owner's checklist for `coach.chezwoody.com/mcp`. Do the steps in order. Nothing here
puts a key or password in the repo or in chat.

Steps 1 to 5 were done on 2026-12-09: `coach.chezwoody.com/mcp` is live, deployed from `main`
with every variable below set, and Claude connects to it. The rest of this file is for setting
it up again or finding a fault.

What runs where:

- **Cloud Run** service `elite-coach-mcp` (us-central1) runs the server.
- **Firebase Hosting** site `chezwoody-coach` serves `coach.chezwoody.com`: the info page, and it
  forwards `/mcp`, `/.well-known/oauth-protected-resource` and `/health` to Cloud Run.
- **Supabase**, FamilyHub's project, holds the coach's data and signs people in.
- **The portal** (`portal.chezwoody.com/oauth/consent`) shows the "Allow Claude to use Elite
  Coach?" page.
- **GitHub Actions** (`.github/workflows/coach-server.yml`) tests every change and deploys `main`.

## Before you start

These come from other phases of the plan (`docs/chezwoody-platform-plan.md`):

1. FamilyHub is on `portal.chezwoody.com`, and Supabase's Site URL is `https://portal.chezwoody.com`.
2. FamilyHub has shipped the change that keeps OAuth tokens away from finance data
   (`public.first_party()`, true only when the token has no `client_id`, on every finance rule
   and the receipts bucket). **Don't turn on the OAuth server before it is applied and
   checked** (COACH_CONNECT.md, steps 1 and 2). Without it, a token given to Claude for the
   coach could also read household finances.
3. FamilyHub has the consent page at `/oauth/consent`. It shows the requesting client's name
   and the host it redirects to, says it can read and change the person's coaching notes, and
   warns when the host isn't `claude.ai` or `claude.com`. Anyone can register a client, so a
   fixed "Allow Claude?" screen would let a look-alike app collect health notes.
4. `chezwoody.com/privacy` and `chezwoody.com/terms` exist. The info page links to them.

## 1. Google Cloud (once)

Run these in Cloud Shell or any terminal signed in to `gcloud` with owner rights on the project.

```bash
PROJECT_ID=chezwoody-familyhub-8f39
REPO=payman-salimi/elite-coach
gcloud config set project "$PROJECT_ID"
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
DEPLOY_SA="elite-coach-deploy@$PROJECT_ID.iam.gserviceaccount.com"
RUNTIME_SA="elite-coach-runtime@$PROJECT_ID.iam.gserviceaccount.com"
```

Turn on the services and make a place for the server's images:

```bash
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  iamcredentials.googleapis.com sts.googleapis.com firebasehosting.googleapis.com
gcloud artifacts repositories create elite-coach --repository-format=docker --location=us-central1
```

Two service accounts: one the server runs as (it needs no rights: it reaches Supabase with each
person's own sign-in), and one GitHub deploys with:

```bash
gcloud iam service-accounts create elite-coach-runtime --display-name="Elite Coach MCP server"
gcloud iam service-accounts create elite-coach-deploy --display-name="Elite Coach deploys from GitHub"
for role in roles/run.admin roles/artifactregistry.writer roles/firebasehosting.admin \
    roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$DEPLOY_SA" --role="$role"
done
gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_SA" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/iam.serviceAccountUser
```

Let GitHub Actions use the deploy account, only from this repo's `main` branch, with no key file:

```bash
gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
gcloud iam workload-identity-pools providers create-oidc elite-coach \
  --location=global --workload-identity-pool=github \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository=='$REPO' && assertion.ref=='refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/$REPO"
echo "GCP_WIF_PROVIDER=projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/elite-coach"
```

If the `workloadIdentityUser` binding answers `IAM_PERMISSION_DENIED` just after the account was
created, wait a minute and run that one command again; the new account takes a moment to settle.

Make the Hosting site (the name must be free across Firebase; if `chezwoody-coach` is taken,
pick another and change it in `server/hosting/.firebaserc`):

```bash
npx firebase-tools hosting:sites:create chezwoody-coach --project "$PROJECT_ID"
```

## 2. GitHub repository variables

In GitHub: the repo's **Settings**, then **Secrets and variables**, then **Actions**, then the
**Variables** tab. These are repository variables, not secrets; none of them is a password.

| Name | Value |
|---|---|
| `GCP_PROJECT_ID` | `chezwoody-familyhub-8f39` |
| `GCP_WIF_PROVIDER` | the line the last command printed |
| `GCP_DEPLOY_SA` | `elite-coach-deploy@chezwoody-familyhub-8f39.iam.gserviceaccount.com` |
| `GCP_RUNTIME_SA` | `elite-coach-runtime@chezwoody-familyhub-8f39.iam.gserviceaccount.com` |
| `SUPABASE_URL` | the project URL, `https://<ref>.supabase.co` (Supabase: Project Settings, Data API) |
| `SUPABASE_PUBLISHABLE_KEY` | the publishable key (Project Settings, API Keys), or the legacy anon key. **Never the secret or service role key.** |
| `SUPABASE_ASYMMETRIC_ONLY` | `true` once step 3.5 is done (refuses old-style tokens without asking Supabase); leave unset before |
| `COACH_DOMAIN_LIVE` | `true` once step 4 is done, so each deploy also checks `coach.chezwoody.com` |

The deploy job stays off until `GCP_PROJECT_ID` is set. After that, every merge to `main` that
touches `server/` or the plugin deploys. To deploy without a change, run the workflow by hand
from the Actions tab. Set all the variables before `GCP_PROJECT_ID`: the job starts once that
one exists and fails if the others are missing.

Optional but cheap: in the repo's **Settings**, **Environments**, `production`, add yourself as
a required reviewer. Each deploy then waits for your click.

## 3. Supabase

FamilyHub owns the database, so its runbook has these steps: `docs/COACH_CONNECT.md` in the
FamilyHub repo. Do its steps 1 to 5 (apply the migrations, check the guard, the coach schema,
admin and invites, the OAuth server, then the live token check), and come back here.

One extra step for this server:

- **Signing keys (recommended).** Authentication, JWT Keys: move to asymmetric keys if the
  project still uses the legacy secret. The server then checks tokens without a network call.
  Then set the `SUPABASE_ASYMMETRIC_ONLY` variable to `true`.

## 4. The domain

1. Firebase console, Hosting, site `chezwoody-coach`, **Add custom domain**: `coach.chezwoody.com`.
2. Add the records it shows at GoDaddy (DNS for chezwoody.com). Certificates can take up to a
   day; usually under an hour.
3. Set the `COACH_DOMAIN_LIVE` variable to `true`.
4. Check: `https://coach.chezwoody.com/health` answers `{"ok":true,...}`, and
   `https://coach.chezwoody.com/.well-known/oauth-protected-resource/mcp` names your Supabase
   project.

## 5. Try it in Claude

1. claude.ai, Settings, Connectors, **Add custom connector**: name `Elite Coach`, URL
   `https://coach.chezwoody.com/mcp`.
2. Connect. You land on the portal's consent page; sign in if asked and allow.
3. In a new chat: "Coach me". Claude should call `get_memory`, see a new person, and start the
   intake.

If Connect fails, check in this order: `/health`, the metadata address, the OAuth server
settings, then the Cloud Run logs (`gcloud run services logs read elite-coach-mcp --region us-central1`).
The server logs failures without anyone's coaching data.

## Costs

Cloud Run scales to zero and Firebase Hosting's free tier covers this traffic, so both should
cost nothing or close to it. Supabase stays on FamilyHub's plan. A free Supabase project pauses
after a week without use; before a public directory listing, the project needs a paid plan.
