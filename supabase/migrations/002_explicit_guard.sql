-- ============================================================
-- TastePass — 002_explicit_guard.sql
-- DB-level protection: an 'inferred' preference must NEVER overwrite
-- an 'explicit' one (PRD Part 6.4 / Part 19). The app layer enforces
-- this (dnaService.upsertPreferences); this trigger enforces it at the
-- database level so even direct REST/API access cannot break the rule.
-- ============================================================

create or replace function public.guard_explicit_preference()
returns trigger
language plpgsql
as $$
declare
  existing_type text;
begin
  -- Only guard UPDATEs that demote an explicit preference
  if TG_OP = 'UPDATE' and OLD.preference_type = 'explicit' and NEW.preference_type = 'explicit' then
    return NEW; -- explicit → explicit edit is allowed (user editing their own pref)
  end if;

  if TG_OP = 'UPDATE' and OLD.preference_type = 'explicit' then
    -- An update is changing an explicit row to (or through) inferred — block
    -- unless the confidence is 1.0 (i.e. it's a legitimate confirmation/promotion
    -- handled by confirmInferredPreference, which sets type back to explicit).
    if NEW.preference_type <> 'explicit' then
      raise exception 'TastePass: cannot overwrite an explicit preference (%) with an inferred one', OLD.preference_key;
    end if;
    return NEW;
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_guard_explicit on public.user_preferences;
create trigger trg_guard_explicit
  before update on public.user_preferences
  for each row execute function public.guard_explicit_preference();

-- Also guard INSERTs: an inferred insert cannot replace an existing explicit row
-- with the same (user_id, category, preference_key). Handled via ON CONFLICT-aware
-- function since plain INSERT with ON CONFLICT DO UPDATE fires UPDATE trigger —
-- which the guard above already blocks. No extra trigger needed for that path.
