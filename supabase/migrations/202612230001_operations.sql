-- Forward migration. Preserve existing purchases and their current access links.
create sequence public.cwl_reference;
alter table orders drop constraint orders_status_check,
  add column reference text unique not null default ('CWL-'||to_char(now() at time zone 'Asia/Kolkata','YYYY')||'-'||to_char(nextval('cwl_reference'),'FM000000000')),
  add column receipt jsonb not null default '{}',
  add column customer_name text not null default '',
  add column accepted_at timestamptz,
  add column refund_reference text unique,
  add column delivered_at timestamptz;
grant usage on sequence cwl_reference to cwl_backend;
update orders o set status=case when o.payment_status='refunded' then 'REFUNDED' when o.status='cancelled' then 'CANCELLED' when g.expires_at<=now() then 'EXPIRED' when o.status='delivered' then 'DELIVERED' else 'AWAITING_PAYMENT' end,
delivered_at=case when o.status='delivered' then o.created_at end,
receipt=jsonb_build_object('name',t.name,'slug',t.slug,'price',o.total_paise,'discount',0,'days',v.validity_days,'version',v.version)
from gifts g join template_versions v on v.id=g.version_id join templates t on t.id=v.template_id where g.order_id=o.id;
alter table orders alter column status set default 'DRAFT',
add constraint orders_status_check check(status in ('DRAFT','AWAITING_PAYMENT','PAYMENT_SUBMITTED','PAYMENT_VERIFIED','PROCESSING','READY','DELIVERED','REVISION_REQUESTED','CANCELLED','REFUNDED','EXPIRED'));
alter table payments add column reviewed_by uuid references profiles, add column note text;
create unique index one_pending_payment on payments(order_id) where status='pending';
create unique index one_verified_payment on payments(order_id) where status='paid';
create table payment_evidence (
  payment_id uuid primary key references payments on delete cascade,
  image bytea not null check(octet_length(image) between 1 and 5242880),
  expires_at timestamptz not null default now()+interval '7 days'
);
create table order_history (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references orders,
 status text not null, actor_id uuid references profiles, created_at timestamptz not null default clock_timestamp()
);
create index history_order on order_history(order_id,created_at);
insert into order_history(order_id,status) select id,status from orders;
create function cwl_order_event() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' then
   if old.status=new.status then return new; end if;
   if not (case old.status
    when 'DRAFT' then new.status='AWAITING_PAYMENT'
    when 'AWAITING_PAYMENT' then new.status in ('PAYMENT_SUBMITTED','CANCELLED','EXPIRED')
    when 'PAYMENT_SUBMITTED' then new.status in ('PAYMENT_VERIFIED','AWAITING_PAYMENT')
    when 'PAYMENT_VERIFIED' then new.status in ('PROCESSING','REFUNDED')
    when 'PROCESSING' then new.status in ('READY','REFUNDED')
    when 'READY' then new.status in ('DELIVERED','REFUNDED')
    when 'DELIVERED' then new.status in ('REVISION_REQUESTED','REFUNDED','EXPIRED')
    when 'REVISION_REQUESTED' then new.status in ('DELIVERED','REFUNDED','EXPIRED')
    when 'EXPIRED' then new.status='REFUNDED' and old.payment_status='paid'
    else false end)
   then raise exception 'Invalid order transition' using errcode='23514'; end if;
 end if;
 if new.status in ('PAYMENT_VERIFIED','PROCESSING','READY','DELIVERED','REVISION_REQUESTED') and new.payment_status<>'paid' then raise exception 'Payment required'; end if;
 insert into public.order_history(order_id,status,actor_id) values(new.id,new.status,nullif(current_setting('cwl.actor',true),'')::uuid);
 return new;
end $$;
create trigger order_event after insert or update of status on orders for each row execute function cwl_order_event();
alter table discount_codes alter column percent drop not null, add column amount_paise integer check(amount_paise>0),
add column max_uses integer check(max_uses>0), add column min_paise integer not null default 0 check(min_paise>=0),
add column template_id uuid references templates, add constraint one_discount check(num_nonnulls(percent,amount_paise)=1);
alter table orders add column coupon_id uuid references discount_codes;
create index coupon_uses on orders(coupon_id);
alter table templates add column featured boolean not null default false, add column preview text;
alter table template_versions add column renderer_version integer;
update template_versions set renderer_version=version;
alter table template_versions alter column renderer_version set not null, alter column renderer_version set default 1;
alter table custom_requests add column details jsonb, add column response text;
alter table contact_messages add column name text, add column status text not null default 'open', add column response text;
alter table reviews add column order_id uuid unique references orders, add column featured boolean not null default false, add column rejected boolean not null default false;
alter table payment_evidence enable row level security;
alter table order_history enable row level security;
revoke all on payment_evidence,order_history from public,anon,authenticated;
do $$
declare t text;
begin
 foreach t in array array['payment_evidence','order_history','payments','discount_codes','reviews','site_settings','contact_messages','templates','categories','template_categories','template_versions'] loop
   execute format('create policy operations on public.%I to cwl_backend using(true) with check(true)',t);
 end loop;
end $$;
grant select,insert on order_history to cwl_backend;
grant select,insert,delete on payment_evidence,template_categories to cwl_backend;
grant select on audit_logs,custom_requests to cwl_backend;
grant select,insert,update on payments,site_settings,contact_messages,discount_codes,reviews,template_versions to cwl_backend;
grant update on templates to cwl_backend;
grant update(status,response) on custom_requests to cwl_backend;
grant update(status,payment_status,expires_at,delivered_at,refund_reference) on orders to cwl_backend;
grant update(expires_at) on gifts to cwl_backend;
grant delete on gifts to cwl_backend;
create index payments_pending on payments(status,created_at);
create index orders_status on orders(status,created_at);
create index support_order on custom_requests(order_id);
create index audit_time on audit_logs(created_at);
