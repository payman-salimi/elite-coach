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
--     own rows whether or not they are still allowed in.
--   * coach.members: a person writes only their own row, through coach.touch_member();
--     only admins read it. It holds a display name and dates, never health details.
--   * coach.invites, coach.admins, coach.settings: admins only.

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

-- Allowed in: an admin, anyone when access is open, or a confirmed email on the invite list.
-- Anonymous sign-ins never count. The invite check relies on confirmed emails, so the
-- project must keep "Confirm email" on.
create function coach.has_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
  and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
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

-- Deletes the person's own documents of the given kinds, with or without access (someone
-- taken off the invite list can still erase their data). With no kinds it deletes every
-- document and their members row (name and dates) too. Returns how many documents went.
create function coach.forget(kinds text[] default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  delete from coach.documents
  where user_id = auth.uid() and (kinds is null or kind = any (kinds));
  get diagnostics n = row_count;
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

alter table coach.settings enable row level security;
alter table coach.admins enable row level security;
alter table coach.invites enable row level security;
alter table coach.members enable row level security;
alter table coach.documents enable row level security;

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

revoke all on all tables in schema coach from public, anon, authenticated;
revoke all on all functions in schema coach from public, anon;
grant select, insert, update, delete on coach.documents to authenticated;
grant select on coach.members, coach.admins to authenticated;
grant select, insert, delete on coach.invites to authenticated;
grant select, update on coach.settings to authenticated;
grant execute on function coach.has_access(), coach.is_admin(), coach.touch_member(text), coach.forget(text[])
  to authenticated;

-- The first admin is added by hand in the SQL editor:
--   insert into coach.admins (user_id) select id from auth.users where email = '<owner email>';
