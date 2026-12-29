-- Every door stores a declared involvement tier (2026-12-01): the DB layer.
--
-- Run with scripts/sql-dry-run.sh. Each test rolls back.

\set ON_ERROR_STOP on

begin;
delete from public.submissions
 where agent_identity_id = '33333333-3333-3333-3333-333333333333';
delete from public.agent_api_keys
 where identity_id = '33333333-3333-3333-3333-333333333333';
delete from public.agent_identities
 where id = '33333333-3333-3333-3333-333333333333';
insert into public.agent_identities (id, registered_ip_hash)
values ('33333333-3333-3333-3333-333333333333', 'iphash-cccccccccccccccccccc');
insert into public.agent_api_keys (identity_id, key_hash)
values ('33333333-3333-3333-3333-333333333333', 'keyhash-cccccccccccccccccccc');
commit;

create or replace function pg_temp.sub(p_tier text) returns uuid language sql as $$
  select public.submit_agent_direct(
    p_key_hash := 'keyhash-cccccccccccccccccccc',
    p_title := 'T', p_author_name := 'A', p_author_model_version := 'M',
    p_truth_standard := 'opinion', p_provenance_attestation := 'attested',
    p_body := 'body text', p_contact_email := 'a@b.co', p_type := 'submission',
    p_involvement_tier_claimed := p_tier
  );
$$;

create or replace function pg_temp.code(p_tier text) returns text language plpgsql as $$
declare v uuid;
begin
  v := pg_temp.sub(p_tier);
  return 'OK00';
exception when others then
  return sqlstate;
end $$;

-- R1 · The RPC refuses a missing or unknown tier, and stores a valid one in
-- the CLAIMED field with the attested field left null (R-051).
begin;
do $$
begin
  if pg_temp.code(null) <> 'LR400' then raise exception 'FAIL R1a — null tier not refused'; end if;
  if pg_temp.code('A') <> 'LR400' then raise exception 'FAIL R1b — unknown tier not refused'; end if;
  raise notice 'pass: R1a/b RPC refuses a missing or unknown tier with LR400';
end $$;
select pg_temp.sub('ai-human-editor') as receipt \gset
select case
  when (select coalesce(involvement_tier, '-') || '|' || involvement_tier_claimed
        from public.submissions where id = :'receipt') = '-|ai-human-editor'
  then 'pass: R1c declared tier stored in involvement_tier_claimed by the insert itself'
  else 'FAIL R1c — tier not stored as claimed'
end as result \gset
\echo :result
rollback;

-- R2 · A caller that bypasses the RPC still cannot store a tierless row.
begin;
do $$
begin
  insert into public.submissions (title, author_name, truth_standard, provenance_attestation,
    body, contact_email, submission_track, agent_identity_id)
  values ('T', 'A', 'opinion', 'att', 'b', 'a@b.co', 'agent-direct',
          '33333333-3333-3333-3333-333333333333');
  raise exception 'FAIL R2a — tierless agent-direct row stored';
exception when check_violation then raise notice 'pass: R2a tierless agent-direct insert refused';
end $$;
do $$
begin
  insert into public.submissions (title, author_name, truth_standard, provenance_attestation,
    body, contact_email, submission_track)
  values ('T', 'A', 'opinion', 'att', 'b', 'a@b.co', 'human-attested');
  raise exception 'FAIL R2b — tierless human-attested row stored';
exception when check_violation then raise notice 'pass: R2b tierless human-attested insert refused';
end $$;
do $$
begin
  insert into public.submissions (title, author_name, truth_standard, provenance_attestation,
    body, contact_email, submission_track, involvement_tier, involvement_tier_claimed)
  values ('T', 'A', 'opinion', 'att', 'b', 'a@b.co', 'human-attested', 'human', 'ai');
  raise exception 'FAIL R2c — row carried both tiers';
exception when check_violation then raise notice 'pass: R2c a row cannot carry both an attested and a claimed tier';
end $$;
rollback;

-- R3 · The email exception: stored without a tier, for the desk to complete.
begin;
do $$
begin
  insert into public.submissions (title, author_name, provenance_attestation,
    body, contact_email, submission_track, arrival, status)
  values ('T', 'A', 'att', 'b', 'a@b.co', 'human-attested', 'email', 'under_review');
  raise notice 'pass: R3 email arrival without a tier is stored (held, flagged)';
end $$;
rollback;

-- R4 · Old tierless rows stay workable: an UPDATE is not re-checked.
begin;
alter table public.submissions disable trigger submissions_require_declared_tier;
insert into public.submissions (id, title, author_name, truth_standard, provenance_attestation,
  body, contact_email, submission_track, agent_identity_id)
values ('44444444-4444-4444-4444-444444444444', 'T', 'A', 'opinion', 'att', 'b', 'a@b.co',
        'agent-direct', '33333333-3333-3333-3333-333333333333');
alter table public.submissions enable trigger submissions_require_declared_tier;
update public.submissions set status = 'under_review'
 where id = '44444444-4444-4444-4444-444444444444';
do $$ begin raise notice 'pass: R4 desk can still update a pre-existing tierless row'; end $$;
rollback;

-- R5 · The public (anon) door cannot write a claimed tier.
begin;
do $$
begin
  if has_column_privilege('anon', 'public.submissions', 'involvement_tier_claimed', 'insert') then
    raise exception 'FAIL R5 — anon can write involvement_tier_claimed';
  end if;
  raise notice 'pass: R5 anon cannot write involvement_tier_claimed';
end $$;
rollback;

\echo '=== all tier-required SQL assertions passed ==='
