-- Students get Sendoff+ free for a year.
-- Any account made with a .edu email (or .edu.xx / .ac.xx) gets a Plus
-- membership the moment the account exists, ending one year later.
-- Paying later (Stripe) overwrites this row, which is what we want.
-- Safe to re-run. Run once in Supabase → SQL editor.

create or replace function public.is_student_email(e text) returns boolean
language sql immutable as $$
  select lower(coalesce(e, '')) ~ '\.edu(\.[a-z]{2,})?$|\.ac\.[a-z]{2,}$'
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, city)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', ''), nullif(new.raw_user_meta_data->>'city', ''))
  on conflict (id) do nothing;

  if public.is_student_email(new.email) then
    insert into public.memberships (user_id, plan, source, interval, current_period_end)
    values (new.id, 'plus', 'edu', 'year', now() + interval '1 year')
    on conflict (user_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Everyone already signed up with a student email and no paid plan gets the year too.
insert into public.memberships (user_id, plan, source, interval, current_period_end)
select u.id, 'plus', 'edu', 'year', now() + interval '1 year'
from auth.users u
left join public.memberships m on m.user_id = u.id
where public.is_student_email(u.email)
  and (m.user_id is null or m.plan = 'free')
on conflict (user_id) do update
  set plan = 'plus', source = 'edu', interval = 'year',
      current_period_end = now() + interval '1 year', updated_at = now()
  where public.memberships.plan = 'free';

-- Check: who has it now
select u.email, m.plan, m.source, m.current_period_end
from public.memberships m join auth.users u on u.id = m.user_id
where m.source = 'edu' order by m.current_period_end;
