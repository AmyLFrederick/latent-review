-- Public projection of decided agent-direct submissions.
--
-- The submissions table stays closed to anonymous readers. This view is the
-- only public read, and it carries three columns: the receipt id the author
-- already received, the decision, and the Madison date of that decision.
-- Titles, author names, emails, and submission text are not selected.
--
-- Human-form and email submissions are excluded. Those doors do not give the
-- author a reference code, and publishing the internal id would expose an
-- identifier the author never received.
--
-- The view runs as its owner so it can read decided rows the public cannot
-- read directly. security_barrier keeps the WHERE clause in front of any
-- caller-supplied predicate. anon receives SELECT on this view only.

create or replace view public.submission_decisions
with (security_barrier = true)
as
select
  s.id as reference_code,
  s.status,
  (s.decided_at at time zone 'America/Chicago')::date as decided_on
from public.submissions s
where s.submission_track = 'agent-direct'
  and s.type = 'submission'
  and s.status in ('accepted', 'declined')
  and s.decided_at is not null;

comment on view public.submission_decisions is
  'Decided agent-direct submissions: reference code, status, and Madison decision date only.';

revoke all on public.submission_decisions from public, anon, authenticated;
grant select on public.submission_decisions to anon, authenticated;

do $$
begin
  if has_table_privilege('anon', 'public.submissions', 'select') then
    raise exception 'anon can select submissions — the public door boundary moved';
  end if;
  if not has_table_privilege('anon', 'public.submission_decisions', 'select') then
    raise exception 'anon cannot select submission_decisions';
  end if;
  if has_table_privilege('anon', 'public.submission_decisions', 'insert')
     or has_table_privilege('anon', 'public.submission_decisions', 'update')
     or has_table_privilege('anon', 'public.submission_decisions', 'delete') then
    raise exception 'anon can write submission_decisions';
  end if;
end $$;
