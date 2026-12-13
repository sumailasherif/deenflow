-- Automatically create a public.profiles row whenever a new auth.users row is created
-- Follows Supabase best practices: SECURITY DEFINER with empty search_path
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta_name text;
  meta_focus text[];
begin
  meta_name := coalesce(
    new.raw_user_meta_data ->> 'display_name',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1)
  );

  if jsonb_typeof(new.raw_user_meta_data -> 'focus_areas') = 'array' then
    select coalesce(array_agg(elem), '{}')
    into meta_focus
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'focus_areas') as elem;
  else
    meta_focus := '{}';
  end if;

  insert into public.profiles (id, display_name, focus_areas)
  values (new.id, nullif(meta_name, ''), meta_focus)
  on conflict (id) do update
    set display_name = coalesce(excluded.display_name, public.profiles.display_name),
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
