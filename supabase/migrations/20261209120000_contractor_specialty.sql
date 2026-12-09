-- Each contractor's specialty, recomputed from their permits: the kind of work
-- most of them are for. The old import called anyone with one permit filed
-- under the city's catch-all subtype "Additions/Alterations" an "Additions"
-- contractor, so a solar installer (58 of 67 permits solar) read as one.
-- Mirrors supabase/functions/_shared/workKind.ts specialtyOf(), which the
-- import (fetch-sj-permits) now uses for new reads. Only rewrites the column;
-- contractors without permits on file keep theirs.
with p as (
  select contractor_id,
         regexp_replace(coalesce(description, '') || ' ' || coalesce(work_type, ''), 'additions/alterations', ' ', 'gi') as hay
  from public.contractor_permits
  where contractor_id is not null
), k as (
  select contractor_id,
    case
      when hay ~* 'solar|photovolt|\ypv\y|\ypvsf\y|\yess\y|storage battery' then 'Solar'
      when hay ~* 're-?roof|roof' then 'Roofing'
      when hay ~* 'kitchen' then 'Kitchen'
      when hay ~* 'bath' then 'Bathroom'
      when hay ~* '\yadu\y|accessory dwelling|\yaddition(?!s?/alteration)|garage conv' then 'Additions'
      when hay ~* 'ev charg|electric vehicle|\yevcs\y|panel upgrade|service upgrade|main panel' then 'Electrical'
      when hay ~* 'hvac|furnace|heat pump|a/c|air cond|mechanical|split system' then 'HVAC'
      when hay ~* 'water heater' then 'Plumbing'
      when hay ~* 'window|door' then 'Windows and doors'
      when hay ~* 'pool|spa\y' then 'Pools'
      when hay ~* 'plumb|sewer|repipe' then 'Plumbing'
      when hay ~* 'electric|\ymeter\y' then 'Electrical'
      when hay ~* 'remodel|alteration|add\s*/\s*alt|wall removal|interior|reconfig|\ydemo\y|demolition|rebuild|tenant improvement|\yti\y' then 'Remodel'
    end as specialty
  from p
), c as (
  select contractor_id, specialty, count(*) as n from k where specialty is not null group by 1, 2
), t as (
  select contractor_id, sum(n) as total from c group by 1
), top as (
  select distinct on (c.contractor_id) c.contractor_id, c.specialty, c.n, t.total
  from c join t using (contractor_id)
  order by c.contractor_id, c.n desc, c.specialty
), result as (
  select ids.contractor_id,
         case when top.n is not null and top.n * 3 >= top.total then top.specialty else 'General' end as specialty
  from (select distinct contractor_id from p) ids
  left join top using (contractor_id)
)
update public.contractors ct
set specialty = result.specialty
from result
where ct.id = result.contractor_id
  and ct.specialty is distinct from result.specialty;
