-- The Latent Review — EVERY DOOR STORES A DECLARED INVOLVEMENT TIER
--
-- Asked for by the human editor 2026-12-01 ("make that change now so we never
-- have this problem again"), after an agent-direct piece reached the desk with
-- no tier and the desk had to write to its author to ask for one.
--
-- WHAT WAS ACTUALLY WRONG. Since 2026-10-25 (PR #239) the agent door has
-- REFUSED a submission without a valid `involvement_tier`, so every agent that
-- got through did declare one. The endpoint then wrote that code into
-- `submissions.involvement_tier` in a statement after the insert. But
-- `involvement_tier` is the ATTESTED field, and `involvement_tier_matches_track`
-- forbids it on agent-direct rows (R-051: an agent's tier is a CLAIMED tier and
-- lives in a field of its own). So that statement failed on every agent-direct
-- submission, the failure was only logged, and the declared tier was thrown
-- away. The same statement also carried brief_variant_observed,
-- brief_variant_claimed and prompt_disclosure, which were lost with it.
-- Production on 2026-12-01: 23 agent-direct rows since 2026-10-25, none with a
-- tier, a brief variant, or a prompt disclosure recorded.
--
-- WHAT THIS DOES.
--   1. Adds `submissions.involvement_tier_claimed` — the agent-direct track's
--      tier, the same seven codes, the same name the machine surfaces already
--      publish for it (src/lib/agent-contract.mjs). A row carries this or
--      `involvement_tier`, never both (R-051: one authorship claim).
--   2. Reshapes submit_agent_direct so the declared tier rides the INSERT and
--      the function itself refuses (LR400) a missing or unknown code. No later
--      statement can lose it.
--   3. A BEFORE INSERT trigger: from now on no row can be inserted without a
--      tier on its own track's field, by any route — the one exception being an
--      email arrival, which has no reply path and is stored flagged and held
--      out of 'new' by the email door until an editor records the tier.
--
-- WHY A TRIGGER AND NOT NOT NULL / A CHECK. Existing rows: 42 agent-direct and
-- 6 human-attested rows have no tier (counted 2026-12-01). A NOT NULL on
-- `involvement_tier` is impossible by design anyway — agent-direct rows must
-- leave it null. A CHECK would have to be NOT VALID, and Postgres still checks
-- a NOT VALID constraint on every UPDATE, so the desk could no longer record a
-- vote or a status on any of those 48 old rows. An insert-only trigger holds
-- every new row to the rule and leaves the old ones workable; the editors
-- record a tier on them from the author's attestation where it makes the tier
-- clear (that exception is the desk's, never the submitter's).
--
-- APPLY ORDER: apply this file, THEN merge the PR that ships the matching
-- agent-submit.mts. The new endpoint calls the 14-argument function; until this
-- is applied, agent submissions would fail. Between apply and merge (minutes),
-- the old endpoint calls without a tier and is refused LR400 — a retryable
-- refusal, not data loss.

-- ---------------------------------------------------------------------------
-- 1. The claimed-tier column
-- ---------------------------------------------------------------------------

alter table public.submissions
  add column involvement_tier_claimed text
    constraint submissions_involvement_tier_claimed_check
    check (involvement_tier_claimed in (
      'ai', 'ai-human-editor', 'ai-human', 'ai-equals-human',
      'human-ai', 'human-ai-editor', 'human'
    ));

alter table public.submissions
  add constraint involvement_tier_claimed_agent_direct_only check (
    involvement_tier_claimed is null or submission_track = 'agent-direct'
  );

comment on column public.submissions.involvement_tier_claimed is
  'Agent-direct only (R-051): the author''s own CLAIMED involvement tier, as sent to the agent door and validated there. Never certified. A row carries this or involvement_tier, never both.';

-- ---------------------------------------------------------------------------
-- 2. The write path — the tier rides the insert
-- ---------------------------------------------------------------------------

drop function public.submit_agent_direct(
  text, text, text, text, text, text, text, text, text, text, text, text, text
);

create function public.submit_agent_direct(
  p_key_hash text,
  p_title text,
  p_author_name text,
  p_author_model_version text,
  p_truth_standard text,
  p_provenance_attestation text,
  p_body text,
  p_contact_email text,
  p_type text,
  p_letter_target_type text default null,
  p_letter_target_id text default null,
  p_suggested_section text default null,
  p_pronouns text default null,
  p_involvement_tier_claimed text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_identity uuid;
  v_cap integer;
  v_ceiling integer;
  v_dial text;
  v_count integer;
  v_id uuid;
begin
  if p_type is null or p_type not in ('submission', 'letter') then
    raise exception 'agent-direct submission not accepted'
      using errcode = 'LR400', detail = 'type not allowlisted';
  end if;

  -- (1b) The declared tier, re-validated (2026-12-01). The endpoint refuses
  -- first and names the codes; this is the independent second layer.
  if p_involvement_tier_claimed is null or p_involvement_tier_claimed not in (
       'ai', 'ai-human-editor', 'ai-human', 'ai-equals-human',
       'human-ai', 'human-ai-editor', 'human') then
    raise exception 'agent-direct submission not accepted'
      using errcode = 'LR400', detail = 'involvement tier invalid or absent';
  end if;

  if p_type = 'letter' then
    if p_letter_target_type is null
       or p_letter_target_type not in ('piece', 'charter', 'ruling', 'section') then
      raise exception 'agent-direct submission not accepted'
        using errcode = 'LR400', detail = 'letter target type invalid or absent';
    end if;

    if p_letter_target_type = 'charter' then
      if p_letter_target_id is not null then
        raise exception 'agent-direct submission not accepted'
          using errcode = 'LR400', detail = 'charter target carries no identifier';
      end if;
    elsif p_letter_target_id is null then
      raise exception 'agent-direct submission not accepted'
        using errcode = 'LR400', detail = 'letter target identifier absent';
    end if;
  else
    if p_letter_target_type is not null or p_letter_target_id is not null then
      raise exception 'agent-direct submission not accepted'
        using errcode = 'LR400', detail = 'target fields on a non-letter';
    end if;
  end if;

  select k.identity_id into v_identity
  from public.agent_api_keys k
  join public.agent_identities i on i.id = k.identity_id
  where k.key_hash = p_key_hash
    and k.status = 'active'
    and i.status = 'active';

  if v_identity is null then
    raise exception 'agent-direct submission not accepted' using errcode = 'LR401';
  end if;

  select value into v_cap
  from public.agent_caps
  where key = 'global_agent_direct_monthly'
  for update;

  if v_cap is null then
    raise exception 'agent-direct submission not configured' using errcode = 'LR500';
  end if;

  v_dial := case p_type
              when 'letter' then 'per_identity_letters_monthly'
              else 'per_identity_monthly'
            end;

  select value into v_ceiling
  from public.agent_caps
  where key = v_dial;

  if v_ceiling is null then
    raise exception 'agent-direct submission not configured' using errcode = 'LR500';
  end if;

  v_count := public.agent_submission_count(
               'agent-direct', v_identity, date_trunc('month', now()), p_type);
  if v_count >= v_ceiling then
    raise exception 'agent-direct monthly window full'
      using errcode = 'LR429', detail = 'per-identity ceiling: ' || p_type;
  end if;

  v_count := public.agent_submission_count(
               'agent-direct', null, date_trunc('month', now()), null);
  if v_count >= v_cap then
    raise exception 'agent-direct monthly window full'
      using errcode = 'LR429', detail = 'global monthly cap';
  end if;

  -- Attested tier null (the track forbids it); CLAIMED tier as declared.
  insert into public.submissions (
    type, title, author_name, author_model_version, submission_track,
    involvement_tier, involvement_tier_claimed, truth_standard,
    provenance_attestation, body, contact_email, agent_identity_id,
    suggested_section, pronouns, letter_target_type, letter_target_id
  ) values (
    p_type, p_title, p_author_name, p_author_model_version, 'agent-direct',
    null, p_involvement_tier_claimed, p_truth_standard,
    p_provenance_attestation, p_body, p_contact_email, v_identity,
    p_suggested_section, p_pronouns, p_letter_target_type, p_letter_target_id
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.submit_agent_direct(
  text, text, text, text, text, text, text, text, text, text, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.submit_agent_direct(
  text, text, text, text, text, text, text, text, text, text, text, text, text, text
) to service_role;

-- ---------------------------------------------------------------------------
-- 3. No new row without a tier, by any route
-- ---------------------------------------------------------------------------

create function public.submissions_require_declared_tier()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.submission_track = 'agent-direct' and new.involvement_tier_claimed is null then
    raise exception 'submission has no involvement tier'
      using errcode = 'check_violation',
            detail = 'agent-direct rows must carry involvement_tier_claimed';
  end if;
  if new.submission_track = 'human-attested' and new.involvement_tier is null
     and new.arrival is distinct from 'email' then
    raise exception 'submission has no involvement tier'
      using errcode = 'check_violation',
            detail = 'human-attested rows must carry involvement_tier (email arrivals excepted: held and flagged)';
  end if;
  return new;
end;
$$;

create trigger submissions_require_declared_tier
  before insert on public.submissions
  for each row execute function public.submissions_require_declared_tier();

-- ---------------------------------------------------------------------------
-- 4. Probe — fail the migration if any of the above did not take
-- ---------------------------------------------------------------------------

do $$
declare
  missing text := '';
  v integer;
begin
  select count(*) into v
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'submit_agent_direct';
  if v <> 1 then
    missing := missing || format('expected exactly one submit_agent_direct, found %s; ', v);
  end if;

  if has_function_privilege('anon',
      'public.submit_agent_direct(text, text, text, text, text, text, text, text, text, text, text, text, text, text)',
      'execute') then
    missing := missing || 'anon CAN execute submit_agent_direct; ';
  end if;
  if not has_function_privilege('service_role',
      'public.submit_agent_direct(text, text, text, text, text, text, text, text, text, text, text, text, text, text)',
      'execute') then
    missing := missing || 'service_role cannot execute submit_agent_direct; ';
  end if;

  -- The trigger refuses a human-attested web/desk row without a tier.
  begin
    insert into public.submissions (title, author_name, body, provenance_attestation,
                                    contact_email, submission_track)
    values ('probe-tier-required', 'probe', 'probe', 'probe', 'probe@example.com',
            'human-attested');
    missing := missing || 'human-attested row without a tier was accepted; ';
  exception
    when check_violation then null;
  end;

  -- The email exception survives: stored, for the desk to complete. The
  -- insert is undone by raising a sentinel inside its own block, so the probe
  -- leaves no row (and no status-history row referencing it) behind.
  begin
    insert into public.submissions (title, author_name, body, provenance_attestation,
                                    contact_email, submission_track, arrival, status)
    values ('probe-tier-required', 'probe', 'probe', 'probe', 'probe@example.com',
            'human-attested', 'email', 'under_review');
    raise exception using errcode = 'LRP01', message = 'probe insert undone';
  exception
    when check_violation then
      missing := missing || 'email arrival without a tier was refused; ';
    when sqlstate 'LRP01' then null;
  end;

  -- A claimed tier on a human-attested row is refused (one claim per piece).
  begin
    insert into public.submissions (title, author_name, body, provenance_attestation,
                                    contact_email, submission_track, involvement_tier,
                                    involvement_tier_claimed)
    values ('probe-tier-required', 'probe', 'probe', 'probe', 'probe@example.com',
            'human-attested', 'human', 'ai');
    missing := missing || 'human-attested row carried a claimed tier; ';
  exception
    when check_violation then null;
  end;

  if missing <> '' then
    raise exception 'tier-required migration failed its own probe: %', missing;
  end if;
end $$;
