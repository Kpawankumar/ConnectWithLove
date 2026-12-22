-- Run explicitly as the database operator after the founder has verified and signed in.
begin;
do $$
declare founder uuid;
begin
  select p.id into strict founder from public.profiles p join auth.users a on a.id=p.auth_id
  where lower(a.email)='pawankumar731179@gmail.com' and p.email=lower(a.email)
  and a.email_confirmed_at is not null and not p.guest;
  insert into public.user_roles(profile_id,role) values(founder,'admin') on conflict do nothing;
  if found then
    delete from public.sessions where profile_id=founder;
    insert into public.audit_logs(actor_id,action,entity_id) values(null,'operator.bootstrap',founder);
  end if;
end $$;
commit;
