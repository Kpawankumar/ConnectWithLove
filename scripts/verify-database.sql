-- Read-only checks for the runtime login. No private rows or keys are returned.
with expected as (
  select unnest(array['profiles','user_roles','sessions','categories','templates','template_categories','template_versions','gift_drafts','orders','order_items','payments','gifts','gift_media','reviews','favorites','custom_requests','contact_messages','discount_codes','wedding_rsvps','audit_logs','site_settings','request_limits','media_cleanup','order_history','payment_evidence']) as name
)
select
  (select count(*)=25 from expected e join pg_class c on c.oid=to_regclass('public.'||e.name)
   where c.relrowsecurity and has_table_privilege(current_user,c.oid,'SELECT')
   and not has_table_privilege('anon',c.oid,'INSERT,UPDATE,DELETE')
   and not has_table_privilege('authenticated',c.oid,'INSERT,UPDATE,DELETE')
   and (e.name in ('templates','template_versions','categories','template_categories') or
    (not has_table_privilege('anon',c.oid,'SELECT') and
     (e.name in ('profiles','favorites') or not has_table_privilege('authenticated',c.oid,'SELECT'))))) as protected_tables,
  (select count(*)=2 from pg_trigger where tgenabled in ('O','A') and
    ((tgrelid='public.gifts'::regclass and tgname='protect_snapshot') or
     (tgrelid='public.orders'::regclass and tgname='order_event'))) as triggers,
  exists(select from pg_constraint where conrelid='public.gift_media'::regclass and conname='gift_media_draft_id_owner_id_fkey' and confupdtype='c') as draft_transfer,
  (select count(distinct t.code)=15 from public.templates t join public.template_versions v on v.template_id=t.id
    where t.code ~ '^CWL0(0[1-9]|1[0-5])$' and v.renderer_version>0) as seeded_versions,
  pg_has_role(current_user,'cwl_backend','USAGE') and not exists
   (select from pg_roles where rolname=current_user and (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb)) as restricted_login,
  exists(select from public.profiles p join public.user_roles r on r.profile_id=p.id
    where p.email='pawankumar731179@gmail.com' and p.auth_id is not null and not p.guest and r.role='admin') as founder_admin;
