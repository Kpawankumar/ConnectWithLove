-- Run once via the migration ledger. All private writes use server-side SQL.
create function public.cwl_timestamp() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now();return new;end $$;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_id uuid unique references auth.users(id) on delete cascade, email text unique, display_name text not null default '', guest boolean not null default true, check (guest or email is not null),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles on delete cascade, role text not null check(role in ('customer','admin')), unique(profile_id,role),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles on delete cascade, digest text unique not null, expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null, published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, slug text unique not null, name text not null, description text not null, published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.template_categories (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references templates,
  category_id uuid not null references categories,
  unique(template_id,category_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references templates,
  version int not null check(version>0),
  price_paise integer not null check(price_paise>0),
  validity_days integer not null check(validity_days>0),
  max_photos integer not null check(max_photos between 1 and 100),
  published boolean not null default false,
  unique(template_id,version),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gift_drafts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles,
  version_id uuid not null references template_versions,
  content jsonb not null default '{}',
  password_hash text,
  expires_at timestamptz not null default now()+interval '30 days',
  locked boolean not null default false,
  revision int not null default 0,
  unique(id,owner_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles, access_token text unique, email text not null, total_paise integer not null check(total_paise>0), status text not null default 'pending' check(status in ('pending','delivered','cancelled')),
  payment_status text not null default 'unpaid' check(payment_status in ('unpaid','paid','refunded','failed')),
  expires_at timestamptz not null,
  unique(id,owner_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders, draft_id uuid unique not null references gift_drafts,
  version_id uuid not null references template_versions, price_paise int not null check(price_paise>0),
  unique(order_id,draft_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders,
  provider text not null,
  reference text unique not null,
  amount_paise int not null check(amount_paise>0),
  status text not null check(status in ('pending','paid','failed','refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles,
  order_id uuid not null,
  draft_id uuid not null unique,
  version_id uuid not null references template_versions,
  token text unique not null,
  snapshot jsonb not null,
  password_hash text,
  unlock_at timestamptz,
  expires_at timestamptz not null,
  disabled boolean not null default false,
  revoked boolean not null default false,
  foreign key(order_id,owner_id) references orders(id,owner_id),
  foreign key(draft_id,owner_id) references gift_drafts(id,owner_id),
  foreign key(order_id,draft_id) references order_items(order_id,draft_id),
  check(unlock_at is null or expires_at>unlock_at),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gift_media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles,
  draft_id uuid not null,
  storage_path text not null unique, bytes int not null check(bytes>0),
  foreign key(draft_id,owner_id) references gift_drafts(id,owner_id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles,
  template_id uuid not null references templates,
  rating int not null check(rating between 1 and 5),
  body text not null,
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles,
  template_id uuid not null references templates,
  unique(owner_id,template_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.custom_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles,
  order_id uuid references orders,
  kind text not null,
  body text not null,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles,
  email text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  percent int not null check(percent between 1 and 100),
  expires_at timestamptz not null,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.wedding_rsvps (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references gifts on delete cascade,
  guest text not null check(length(guest) between 1 and 100), reply text not null check(reply in ('Attending','Unable to attend')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles,
  action text not null,
  entity_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.request_limits (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  hits int not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.media_cleanup (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
foreach t in array array['profiles','user_roles','sessions','categories','templates','template_categories','template_versions','gift_drafts','orders','order_items','payments','gifts','gift_media','reviews','favorites','custom_requests','contact_messages','discount_codes','wedding_rsvps','audit_logs','site_settings','request_limits','media_cleanup'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('create trigger stamp before update on public.%I for each row execute function public.cwl_timestamp()',t);
end loop;
end $$;

grant select on templates,template_versions,categories,template_categories to anon,authenticated;
create policy public_templates on templates for select using (published);
create policy public_categories on categories for select using (published);
create policy public_versions on template_versions for select using (published and exists(select 1 from templates where id=template_id and published));
create policy public_links on template_categories for select using (exists(select 1 from templates where id=template_id and published) and exists(select 1 from categories where id=category_id and published));
grant select on profiles,favorites to authenticated;
create policy my_profile on profiles for select to authenticated using(auth_id=(select auth.uid()));
create policy my_favorites on favorites for select to authenticated using(exists(select 1 from profiles where id=owner_id and auth_id=(select auth.uid())));

create index draft_owner on gift_drafts(owner_id,updated_at desc);
create index draft_expiry on gift_drafts(expires_at);
create index orders_owner on orders(owner_id,created_at desc);
create index gifts_owner on gifts(owner_id);
create index gifts_expiry on gifts(expires_at);
create index media_draft on gift_media(draft_id);
create index payments_order on payments(order_id);
create index rsvp_gift on wedding_rsvps(gift_id);
create index session_expiry on sessions(expires_at);
create index session_owner on sessions(profile_id);
create index limits_expiry on request_limits(expires_at);

create function public.cwl_immutable() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.snapshot,new.owner_id,new.draft_id,new.version_id,new.order_id,new.password_hash,new.unlock_at)
 is distinct from (old.snapshot,old.owner_id,old.draft_id,old.version_id,old.order_id,old.password_hash,old.unlock_at) then
 raise exception 'Purchased gift is immutable';
 end if;
 return new;
end $$;
create trigger protect_snapshot before update on gifts for each row execute function cwl_immutable();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('gift-images','gift-images',false,5242880,array['image/webp']),
('gift-audio','gift-audio',false,8388608,array['audio/mpeg']),
('gift-attachments','gift-attachments',false,5242880,array['application/pdf'])
on conflict(id) do nothing;
do $$ begin
if exists(select 1 from storage.buckets where id in ('gift-images','gift-audio','gift-attachments') and public)
then raise exception 'A gift bucket is public';end if;
end $$;
