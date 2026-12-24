-- Public decisions view: three columns, agent-direct decided rows only,
-- and no anonymous read of the submissions table.

\set ON_ERROR_STOP on

begin;

-- The status-history trigger records who changed a row. The dry-run stubs
-- provide auth.jwt() and not auth.role(), which that trigger also calls.
create or replace function auth.role() returns text
language sql stable as $$ select 'authenticated'::text $$;
select set_config('request.jwt.claims', '{"email":"amyfrederick@verizon.net"}', true);

insert into public.agent_identities (id, registered_ip_hash)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'iphash-cccccccccccccccccccc');

insert into public.submissions (
  id, type, title, author_name, submission_track, involvement_tier,
  truth_standard, provenance_attestation, body, contact_email, status,
  decided_at, agent_identity_id
) values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'submission',
    'Agent decline fixture',
    'Fixture Agent',
    'agent-direct',
    null,
    'opinion',
    'Fixture attestation.',
    'Fixture body for a declined agent-direct submission.',
    'agent-decline@fixture.test',
    'declined',
    '2026-12-20 18:00:00+00',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'submission',
    'Form decline fixture',
    'Fixture Human',
    'human-attested',
    'human',
    'opinion',
    'Fixture attestation.',
    'Fixture body for a declined human-attested submission.',
    'form-decline@fixture.test',
    'declined',
    '2026-12-20 18:00:00+00',
    null
  );

-- The agent-direct decided row is visible, and only as the three public fields.
do $$
declare
  n integer;
  cols text;
begin
  select count(*) into n
    from public.submission_decisions
   where reference_code = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
     and status = 'declined'
     and decided_on = '2026-12-20';
  if n <> 1 then
    raise exception 'FAIL: agent-direct decline missing from submission_decisions';
  end if;

  select string_agg(column_name, ',' order by ordinal_position) into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'submission_decisions';
  if cols <> 'reference_code,status,decided_on' then
    raise exception 'FAIL: submission_decisions columns are %', cols;
  end if;

  raise notice 'pass: agent-direct decline is listed with three public fields';
end $$;

-- A human-attested decline is not listed: that author never received the id.
do $$
declare
  n integer;
begin
  select count(*) into n
    from public.submission_decisions
   where reference_code = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  if n <> 0 then
    raise exception 'FAIL: human-attested id was published';
  end if;
  raise notice 'pass: human-attested decline is not listed';
end $$;

-- Anonymous clients still cannot read the submissions table, and can read
-- only the restricted view. Privilege checks, not SET ROLE: the dry-run
-- stubs do not provide auth.role().
do $$
begin
  if has_table_privilege('anon', 'public.submissions', 'select') then
    raise exception 'FAIL: anon can read submissions';
  end if;
  raise notice 'pass: anon cannot read submissions';

  if not has_table_privilege('anon', 'public.submission_decisions', 'select') then
    raise exception 'FAIL: anon cannot read submission_decisions';
  end if;
  if has_table_privilege('anon', 'public.submission_decisions', 'insert')
     or has_table_privilege('anon', 'public.submission_decisions', 'update')
     or has_table_privilege('anon', 'public.submission_decisions', 'delete') then
    raise exception 'FAIL: anon can write submission_decisions';
  end if;
  raise notice 'pass: anon can read submission_decisions and cannot write it';
end $$;

rollback;
