-- Run after supabase_stub.sql and coach_schema.sql. Fails loudly on the first wrong answer.
\set ON_ERROR_STOP on
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'admin@x.test', now()),
  ('00000000-0000-0000-0000-00000000000b', 'Invited@x.test', now()),
  ('00000000-0000-0000-0000-00000000000c', 'stranger@x.test', now()),
  ('00000000-0000-0000-0000-00000000000d', 'unconfirmed@x.test', null);
insert into coach.admins values ('00000000-0000-0000-0000-00000000000a');
insert into coach.invites (email) values ('invited@x.test'), ('unconfirmed@x.test');

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', u, false);
$$;
create function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAILED: %', what; end if;
  raise notice 'ok: %', what;
end $$;

set role authenticated;

-- Invited person
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(coach.has_access(), 'invited, confirmed email has access (case-insensitive)');
insert into coach.documents (id, kind, data) values ('profile', 'profile', '{"name":"Sam"}');
select coach.touch_member('Sam');
select pg_temp.expect((select count(*) from coach.documents) = 1, 'invited sees own document');
select pg_temp.expect((select count(*) from coach.members) = 0, 'non-admin cannot read members');
select pg_temp.expect((select count(*) from coach.invites) = 0, 'non-admin cannot read invites');
do $$ begin
  insert into coach.documents (user_id, id, kind) values
    ('00000000-0000-0000-0000-00000000000c', 'profile', 'profile');
  raise exception 'FAILED: wrote another person''s row';
exception when insufficient_privilege then raise notice 'ok: cannot write another person''s row';
end $$;
do $$ begin
  insert into coach.documents (id, kind) values ('Bad Id', 'profile');
  raise exception 'FAILED: bad id accepted';
exception when check_violation then raise notice 'ok: bad document id rejected';
end $$;
do $$ begin
  update coach.settings set access = 'open';
  if found then raise exception 'FAILED: non-admin opened access'; end if;
  raise notice 'ok: non-admin cannot change settings';
end $$;

-- A week near the server's 250 KB cap still fits the database check
insert into coach.documents (id, kind, data)
  select 'week-2026-12-07', 'week', jsonb_build_object('notes', jsonb_agg(repeat('x', 90) || g))
  from generate_series(1, 2500) g;
select pg_temp.expect(
  (select octet_length(data::text) from coach.documents where id = 'week-2026-12-07') > 240000,
  'a 240 KB week saves');

-- Anonymous sign-in with an invited user's id doesn't count
select set_config('request.jwt.claims', '{"is_anonymous": true}', false);
select pg_temp.expect(not coach.has_access(), 'anonymous token has no access');
select set_config('request.jwt.claims', '', false);

-- Taken off the invite list: can't read, can still delete and leave
reset role;
delete from coach.invites where email = 'invited@x.test';
set role authenticated;
select pg_temp.expect((select count(*) from coach.documents) = 0, 'uninvited person reads nothing');
select pg_temp.expect(coach.forget(array['week']) = 1, 'forget one kind deletes just that kind');
select pg_temp.expect(coach.forget() = 1, 'forget everything deletes the rest');
reset role;
select pg_temp.expect(
  (select count(*) from coach.documents where user_id = '00000000-0000-0000-0000-00000000000b') = 0,
  'uninvited person deleted their own documents');
select pg_temp.expect(
  (select count(*) from coach.members where user_id = '00000000-0000-0000-0000-00000000000b') = 0,
  'forget everything removed the members row');
insert into coach.invites (email) values ('invited@x.test');
insert into coach.members (user_id, display_name) values ('00000000-0000-0000-0000-00000000000b', 'Sam');
set role authenticated;

-- Stranger
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect(not coach.has_access(), 'stranger has no access');
select pg_temp.expect((select count(*) from coach.documents) = 0, 'stranger sees no documents');
do $$ begin
  insert into coach.documents (id, kind) values ('profile', 'profile');
  raise exception 'FAILED: stranger wrote';
exception when insufficient_privilege then raise notice 'ok: stranger cannot write';
end $$;
do $$ begin
  perform coach.touch_member('x');
  raise exception 'FAILED: stranger touched members';
exception when insufficient_privilege then raise notice 'ok: stranger cannot join members';
end $$;

-- Unconfirmed email on the invite list
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select pg_temp.expect(not coach.has_access(), 'unconfirmed email has no access');

-- Admin
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(coach.has_access(), 'admin has access');
select pg_temp.expect((select count(*) from coach.documents) = 0, 'admin cannot read others'' documents');
select pg_temp.expect((select count(*) from coach.members) = 1, 'admin reads members');
select pg_temp.expect((select display_name from coach.members) = 'Sam', 'members keeps display name');
-- The portal's coach chat: the admin's own, one answer at a time, never for a connected app
select pg_temp.expect(coach.claim_chat('00000000-0000-0000-0000-0000000000c1', 'workouts'), 'admin starts a coach chat');
select pg_temp.expect(not coach.claim_chat('00000000-0000-0000-0000-0000000000c1', 'workouts'), 'a second answer waits for the first');
select pg_temp.expect(not coach.claim_chat('00000000-0000-0000-0000-0000000000c2', 'meals'), 'and so does the nutritionist');
update coach.chats set busy_until = null;
select pg_temp.expect(coach.claim_chat('00000000-0000-0000-0000-0000000000c2', 'meals'), 'the nutritionist has a chat of its own');
update coach.chats set busy_until = null;
select pg_temp.expect(coach.claim_chat('00000000-0000-0000-0000-0000000000c3', 'workouts'), 'a new chat starts');
select pg_temp.expect((select count(*) from coach.chats) = 3, 'beside the previous ones');
select coach.add_chat_cost(1.5), coach.add_chat_cost(2);
select pg_temp.expect((select usd from coach.chat_costs) = 3.5, 'chat costs add up');
-- The admin's token for a connected app keeps coaching access but no admin powers
select set_config('request.jwt.claims', '{"client_id": "some-app"}', false);
select pg_temp.expect(not coach.is_admin(), 'connected app is not an admin');
select pg_temp.expect(coach.has_access(), 'connected app keeps the admin''s coaching access');
select pg_temp.expect((select count(*) from coach.members) = 0, 'connected app cannot read members');
select pg_temp.expect((select count(*) from coach.invites) = 0, 'connected app cannot read invites');
select pg_temp.expect(not coach.has_chat(), 'connected app has no coach chat');
select pg_temp.expect((select count(*) from coach.chats) = 0, 'connected app cannot read the chat');
select coach.forget(array['weigh_in']);
do $$ begin
  update coach.settings set access = 'open';
  if found then raise exception 'FAILED: connected app opened access'; end if;
  raise notice 'ok: connected app cannot change settings';
end $$;
select set_config('request.jwt.claims', '', false);
select pg_temp.expect((select count(*) from coach.chats) = 0, 'forgetting anything erases the chat');
update coach.settings set access = 'open';

-- Open access lets the stranger in
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect(coach.has_access(), 'open access lets anyone signed in');
select pg_temp.expect(not coach.has_chat(), 'open access does not open the chat');

-- With the portal's permissions table, a connected app needs the person's tick
reset role;
create table public.app_grants (user_id uuid, client_id text, areas text[]);
insert into public.app_grants values ('00000000-0000-0000-0000-00000000000c', 'coach-app', '{coach}'),
  ('00000000-0000-0000-0000-00000000000c', 'lists-app', '{lists}');
set role authenticated;
select pg_temp.expect(coach.has_access(), 'the portal session needs no tick');
select set_config('request.jwt.claims', '{"client_id": "coach-app"}', false);
select pg_temp.expect(coach.has_access(), 'a ticked app is let in');
select set_config('request.jwt.claims', '{"client_id": "lists-app"}', false);
select pg_temp.expect(not coach.has_access(), 'an app without the tick is not');
do $$ begin
  perform coach.forget();
  raise exception 'FAILED: an app without the tick erased notes';
exception when insufficient_privilege then raise notice 'ok: it cannot erase notes either';
end $$;
select set_config('request.jwt.claims', '', false);

-- Signed out
select pg_temp.as_user('');
do $$ begin
  perform coach.forget();
  raise exception 'FAILED: signed-out forget ran';
exception when insufficient_privilege then raise notice 'ok: signed-out forget refused';
end $$;
select pg_temp.expect(not coach.has_access(), 'signed out has no access');

reset role;
set role anon;
do $$ begin
  perform 1 from coach.documents;
  raise exception 'FAILED: anon read documents';
exception when insufficient_privilege then raise notice 'ok: anon cannot read documents';
end $$;
reset role;
select 'ALL RLS TESTS PASSED';
