-- Inherit these privileges from a dedicated server login. Never grant
-- membership to anon, authenticated or the API authenticator.
create role cwl_backend nologin;
grant usage on schema public to cwl_backend;
grant select on templates,template_versions,categories,template_categories to cwl_backend;
grant select,insert,update,delete on sessions,request_limits,gift_drafts to cwl_backend;
grant select,insert,delete on gift_media,media_cleanup,favorites,wedding_rsvps to cwl_backend;
grant select,insert on profiles,orders,gifts,order_items,user_roles to cwl_backend;
grant update(display_name,guest) on profiles to cwl_backend;
grant update(disabled,revoked,token) on gifts to cwl_backend;
-- Row locks on orders require UPDATE privilege on at least one column.
grant update(updated_at) on orders to cwl_backend;
grant insert on audit_logs,custom_requests to cwl_backend;

do $$
declare t text;
begin
  foreach t in array array['sessions','request_limits','gift_drafts','gift_media',
      'media_cleanup','favorites','wedding_rsvps','profiles','orders','gifts',
      'order_items','audit_logs','custom_requests'] loop
    execute format('create policy backend on public.%I to cwl_backend using (true) with check (true)', t);
  end loop;
end $$;
create policy backend_roles on user_roles for select to cwl_backend using(true);
create policy backend_customer on user_roles for insert to cwl_backend with check(role='customer');
