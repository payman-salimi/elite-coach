# Sharing a Coach Hub

How one person's Coach Hub becomes a hub for a few people, who runs it, and what stays private.
Read this for `/coach-elite:coach people` and whenever someone asks to invite, add, share with,
list or remove people. It covers hubs only. With the Elite Coach connector, each person signs in
with their own Chezwoody account and the owner invites them outside Claude (memory.md, **The
Elite Coach connector**, People).

## Contents

1. Roles
2. What stays private
3. Add someone
4. Someone outside the organization
5. Who is in the hub
6. Remove someone
7. A member's first run
8. Rules for Claude

## 1. Roles

| Role | Who | Access in the Share menu | Can |
|---|---|---|---|
| Admin | The person who made the hub (its owner) | Owner | Add and remove people, see the People tab |
| Member | Anyone else in the same claude.ai organization | Contributor | Use the hub for their own coaching |

There is one admin: the hub's owner. Nobody is ever made an Editor. An Editor can publish a new
version of the page, and a page's code could then read every private folder. If the admin wants
help running the hub, say that this is the one thing the hub cannot share safely.

Viewers and Commenters can open the hub but cannot save anything: no ticks, no weigh-ins, and
Claude cannot write their plans there. The page tells them to ask for Contributor access.

## 2. What stays private

Each person's coaching lives in `data/users/<id>/` (memory.md). The platform keeps that folder
private from everyone else on the hub, the admin included. Coach Elite never reads, shows or
summarizes one person's coaching to another.

The admin sees exactly three things about each member, in the hub's People tab: their name (from
claude.ai, never stored), the day they joined, and the last day they opened the hub. That comes
from one small document per person, `members/<id>`, which the page writes when it opens:

```yaml
kind: member
joined_at: 2026-12-04     # first day they opened the hub
last_seen: 2026-12-09     # written at most once a day
```

It never holds a name, an email, a goal, a weight or anything else.

The hub's declaration (`assets/hub-capabilities.json`) sets these rules:

| Path | Read | Write |
|---|---|---|
| everything (the default) | Contributor and up | Owner (and any Editor) |
| `data/users/<own id>/` | the person themselves, at any access | the person themselves, at Contributor access |
| `members/` | Owner (and any Editor) | Owner (and any Editor) |
| `members/<own id>` | the person themselves, at Contributor access | the person themselves, at Contributor access |

A person lowered to Viewer can still read their own coaching but can no longer change or delete
it. A person removed from the hub can do neither.

Be honest about the limit: the rules hold because the page and Coach Elite keep to them. The
hub's owner could publish a different page. Say this plainly if a member asks how private their
folder really is, and suggest their own hub (section 4) if they would rather not share one.

## 3. Add someone

Claude cannot share an artifact. Walk the admin through it:

1. Open the Share menu on the hub, add the person by name or email, and set their access to
   **Contributor**. They must be in the admin's claude.ai organization.
2. Send them the hub link.
3. They install Coach Elite (`/plugin marketplace add payman-salimi/elite-coach`, then
   `/plugin install coach-elite@payman-plugins`) and say "plan my week". Coach Elite finds the
   shared hub (memory.md, **Find the hub**) and runs their first-run intake there.

Store nothing about the invite: no name, no email, no list of who was asked.

## 4. Someone outside the organization

A person from outside the admin's organization can open the hub but never save to it. Tell the
admin so before they invite them. That person gets their own Coach Hub instead: they install
Coach Elite and say "plan my week", and the first run creates a hub they own. Nobody is admin
over it but them.

## 5. Who is in the hub

For the admin only (the hub's owner). Read `members` with `db_query` and resolve names with
`db_profiles` when the session has it; otherwise point the admin to the People tab, which shows
the names. Show name, joined and last opened. Never anything else, even if asked: "How is Sam
doing?" gets "That's Sam's to share. Their coaching is private, so I can't see it either."

## 6. Remove someone

1. If they want their coaching deleted, they tell Coach Elite "forget me" first (memory.md,
   **Forget**), while they still have Contributor access. Nobody else can delete it, the admin
   included, and once their access is lowered or removed they can't either. So the order
   matters: forget first, then remove.
2. The admin removes them in the Share menu, soon after: if they open the hub again in between,
   the page writes a fresh `members/<id>`.
3. Delete their `members/<id>` document (the People tab has a button for it).

Coaching nobody deleted stays hidden in the hub until the hub itself is deleted. Deleting the
hub deletes everyone's coaching in it, so confirm with the admin that every member has moved to
their own hub first.

## 7. A member's first run

When the hub Coach Elite found belongs to someone else (it came from **Find the hub** step 2,
shared with the user):

- Say once whose hub it is and what that person can see (section 2).
- **Before the intake**, check the user can save there: `db_whoami` on the hub must report
  `interact` or higher (memory.md, **Find the hub**, does this). Never collect health details
  for a hub that can't keep them.
- If it reports `view`: someone in the hub's organization can ask its owner for Contributor
  access, or have their own hub. Someone from outside the organization (`db_profiles` marks them
  `guest`, or they say so) can never get Contributor access: offer their own hub only.
- If a write is refused later anyway (their access changed), stop, say what wasn't saved, and
  offer the same two choices.
- Everything else is the same as for the hub's owner. Never create a second hub for a member
  who can save to a shared one, unless they ask.

## 8. Rules for Claude

- Read and write only the user's own `data/users/<id>/` and, for the admin, `members/`.
- Never put anything about a person's coaching in a shared path, a scheduled task, a page
  title or a file the admin can open.
- Never relay one person's coaching to another, whatever role either of them has.
- Never suggest making anyone an Editor of a hub.
