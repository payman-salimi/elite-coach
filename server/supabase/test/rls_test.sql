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
update coach.settings set access = 'open';

-- Open access lets the stranger in
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.expect(coach.has_access(), 'open access lets anyone signed in');

-- Signed out
select pg_temp.as_user('');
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
