-- Elite Coach data, in the coach schema of Chezwoody's Supabase project.
-- Copy this file into FamilyHub's supabase/migrations as <timestamp>_coach_schema.sql;
-- FamilyHub owns the project's migration history.
--
-- After it is applied, add "coach" to the exposed API schemas (Settings > API, or
-- [api] schemas in config.toml) so the server can reach it through the Data API.
--
-- Who can see what:
--   * coach.documents: each person reads and writes only their own rows, from any token
--     (a portal session or an OAuth token the person approved on the consent page), and
--     only while coach.has_access() says they are allowed in. coach.forget() erases their
--     own rows whether or not they are still allowed in. An OAuth token also needs the
--     person to have ticked Elite Coach notes for that app (coach.app_allowed()).
--   * coach.members: a person writes only their own row, through coach.touch_member();
--     only admins read it. It holds a display name and dates, never health details.
--   * coach.invites, coach.admins, coach.settings: admins only.
--   * coach.chats, coach.chat_costs: the person's own, from a portal session, while
--     coach.has_chat() says they may use the portal's chat (admins only, to start with).

create schema if not exists coach;
revoke all on schema coach from public, anon;
grant usage on schema coach to authenticated;

create table coach.settings (
  id boolean primary key default true check (id),
  access text not null default 'invite' check (access in ('invite', 'open'))
);
insert into coach.settings default values;

create table coach.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

create table coach.invites (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%'),
  invited_at timestamptz not null default now(),
  invited_by uuid references auth.users (id) on delete set null
);

create table coach.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table coach.documents (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[a-z][a-z0-9-]{0,63}$'),
  kind text not null check (kind in
    ('profile', 'preferences', 'decisions', 'history', 'week', 'log', 'weigh_in', 'next')),
  -- The server caps a week at 250 KB of compact JSON; jsonb's text form is a little longer.
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 400000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index documents_user_kind on coach.documents (user_id, kind, id);

-- Admin powers (settings, invites, the member list) need a first-party session: the portal
-- or the SQL editor. A token issued to a connected app (it carries a client_id claim) never
-- counts, so approving Claude doesn't hand it the admin's powers. has_access() below still
-- lets an admin use their own coaching notes through Claude.
create function coach.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'client_id', '') = ''
  and exists (select 1 from coach.admins where user_id = auth.uid());
$$;

-- The same text is in FamilyHub's 202701190001_connected_apps.sql. Change both together.
/* The portal, or an app the person allowed to use their coach notes. */
create function coach.app_allowed() returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  client text := coalesce(auth.jwt() ->> 'client_id', '');
begin
  -- Without the portal's permissions table, the coach is the only thing an app can be approved for.
  if client = '' or to_regclass('public.app_grants') is null then
    return true;
  end if;
  return exists (select 1 from public.app_grants
    where user_id = auth.uid() and client_id = client and 'coach' = any (areas));
end $$;

-- Allowed in: an admin, anyone when access is open, or a confirmed email on the invite list.
-- Anonymous sign-ins never count. The invite check relies on confirmed emails, so the
-- project must keep "Confirm email" on.
create function coach.has_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
  and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  and coach.app_allowed()
  and (
    exists (select 1 from coach.admins where user_id = auth.uid())
    or (select access from coach.settings) = 'open'
    or exists (
      select 1
      from auth.users u
      join coach.invites i on i.email = lower(u.email)
      where u.id = auth.uid() and u.email_confirmed_at is not null
    )
  );
$$;

-- Records that the person used the coach today. Only touches their own row.
create function coach.touch_member(name text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coach.has_access() then
    raise exception 'No access to Elite Coach' using errcode = '42501';
  end if;
  insert into coach.members (user_id, display_name)
  values (auth.uid(), nullif(left(btrim(name), 80), ''))
  on conflict (user_id) do update
    set last_seen_at = now(),
        display_name = coalesce(excluded.display_name, coach.members.display_name);
end;
$$;

-- The coach chat in FamilyHub's portal. coach.chats holds the person's conversations on
-- each topic (workouts, and meals with the nutritionist), and coach.chat_costs what each person's
-- chats have cost by month, for the monthly cap. Both need a portal session: a token given to
-- a connected app reaches neither.
--
-- Who may use the chat: coach admins, to start with. Opening it to everyone who is let into
-- the coach means changing this function alone.
create function coach.has_chat() returns boolean
language sql stable security definer set search_path = '' as $$
  select coach.is_admin();
$$;

create table coach.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic text not null default 'workouts' check (topic in ('workouts', 'meals')),
  -- Text, not jsonb: Claude checks that a conversation comes back exactly as it was, and jsonb
  -- reorders keys.
  body text not null default '' check (octet_length(body) <= 3000000),
  -- Set while an answer is being written, so two screens can't write at once.
  busy_until timestamptz,
  -- What the person asked first. Empty for a chat from before titles, until its next message.
  title text not null default '' check (char_length(title) <= 100),
  updated_at timestamptz not null default now()
);
create index chats_latest on coach.chats (user_id, topic, updated_at desc);

create table coach.chat_costs (
  user_id uuid not null references auth.users (id) on delete cascade,
  month date not null,
  usd numeric(10, 6) not null default 0,
  primary key (user_id, month)
);

-- Takes one conversation for one answer, starting it if it is new. Returns false while an answer
-- is being written in any of the person's chats: all of them can save the same week.
create function coach.claim_chat(chat uuid, chat_topic text) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  if exists (
    select 1 from coach.chats
    where user_id = auth.uid() and id <> chat and busy_until > now()
  ) then
    return false;
  end if;
  insert into coach.chats as c (id, user_id, topic, busy_until)
  values (chat, auth.uid(), chat_topic, now() + interval '6 minutes')
  on conflict (id) do update set busy_until = excluded.busy_until
    where c.topic = excluded.topic and (c.busy_until is null or c.busy_until < now());
  return found;
end;
$$;

-- Adds to the person's own cost this month. It only ever goes up.
create function coach.add_chat_cost(amount numeric) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coach.has_chat() then
    raise exception 'No access to the coach chat' using errcode = '42501';
  end if;
  if amount is null or amount < 0 or amount > 100 then
    raise exception 'Not a cost' using errcode = '22023';
  end if;
  insert into coach.chat_costs as c (user_id, month, usd)
  values (auth.uid(), date_trunc('month', now() at time zone 'utc')::date, amount)
  on conflict (user_id, month) do update set usd = c.usd + excluded.usd;
end;
$$;

-- Deletes the person's own documents of the given kinds, with or without access (someone
-- taken off the invite list can still erase their data). With no kinds it deletes every
-- document and their members row (name and dates) too. Any call also deletes
-- their chats. Returns how many documents went.
create function coach.forget(kinds text[] default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if not coach.app_allowed() then
    raise exception 'This app may not use Elite Coach notes' using errcode = '42501';
  end if;
  delete from coach.documents
  where user_id = auth.uid() and (kinds is null or kind = any (kinds));
  get diagnostics n = row_count;
  -- Any part of memory can also have been said in the portal's chat.
  delete from coach.chats where user_id = auth.uid();
  if kinds is null then
    delete from coach.members where user_id = auth.uid();
  end if;
  return n;
end;
$$;

create function coach.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger documents_updated_at before insert or update on coach.documents
  for each row execute function coach.set_updated_at();
create trigger chats_updated_at before insert or update on coach.chats
  for each row execute function coach.set_updated_at();

alter table coach.settings enable row level security;
alter table coach.admins enable row level security;
alter table coach.invites enable row level security;
alter table coach.members enable row level security;
alter table coach.documents enable row level security;
alter table coach.chats enable row level security;
alter table coach.chat_costs enable row level security;

create policy settings_admin on coach.settings for all to authenticated
  using (coach.is_admin()) with check (coach.is_admin());
create policy admins_admin on coach.admins for select to authenticated
  using (coach.is_admin());
create policy invites_admin on coach.invites for all to authenticated
  using (coach.is_admin()) with check (coach.is_admin());
create policy members_admin_read on coach.members for select to authenticated
  using (coach.is_admin());
create policy documents_read on coach.documents for select to authenticated
  using (user_id = auth.uid() and coach.has_access());
create policy documents_insert on coach.documents for insert to authenticated
  with check (user_id = auth.uid() and coach.has_access());
create policy documents_update on coach.documents for update to authenticated
  using (user_id = auth.uid() and coach.has_access())
  with check (user_id = auth.uid() and coach.has_access());
create policy documents_delete on coach.documents for delete to authenticated
  using (user_id = auth.uid() and coach.has_access());
create policy chats_own on coach.chats for all to authenticated
  using (user_id = auth.uid() and coach.has_chat())
  with check (user_id = auth.uid() and coach.has_chat());
create policy chat_costs_own on coach.chat_costs for select to authenticated
  using (user_id = auth.uid() and coach.has_chat());

revoke all on all tables in schema coach from public, anon, authenticated;
revoke all on all functions in schema coach from public, anon;
grant select, insert, update, delete on coach.documents to authenticated;
grant select, insert, update, delete on coach.chats to authenticated;
grant select on coach.members, coach.admins, coach.chat_costs to authenticated;
grant select, insert, delete on coach.invites to authenticated;
grant select, update on coach.settings to authenticated;
grant execute on function coach.app_allowed(), coach.has_access(), coach.is_admin(), coach.touch_member(text), coach.forget(text[]),
  coach.has_chat(), coach.claim_chat(uuid, text), coach.add_chat_cost(numeric)
  to authenticated;

-- The first admin is added by hand in the SQL editor:
--   insert into coach.admins (user_id) select id from auth.users where email = '<owner email>';
