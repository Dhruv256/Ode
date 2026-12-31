begin;
-- Clerk subjects are text. Keep a stable UUID for foreign keys within this feature.
create table public.new_year_creators (
 id uuid primary key default gen_random_uuid(),
 clerk_id text unique not null
);
create table public.new_year_wishes (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.new_year_creators(id),
 recipient_name text not null check(length(trim(recipient_name)) between 1 and 80),
 public_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text,'-','')
   check(public_token ~ '^[a-f0-9]{64}$'),
 theme text not null default 'retro_os' check(theme in ('retro_os','midnight','scrapbook')),
 tone text not null check(tone in ('funny','heartfelt','roast')),
 custom_message text check(length(custom_message)<=1500),
 generated_message text not null,
 sender_name text not null default 'Dhruv',
 is_published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index new_year_owner on public.new_year_wishes(owner_id,updated_at desc);
create table public.new_year_wish_photos (
 id uuid primary key default gen_random_uuid(),
 wish_id uuid not null references public.new_year_wishes(id) on delete cascade,
 storage_path text not null unique check(storage_path ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$'),
 display_order integer not null check(display_order between 1 and 3),
 created_at timestamptz not null default now(),
 unique(wish_id,display_order) deferrable initially deferred
);
create table public.new_year_cleanup (
 path text primary key, due timestamptz not null default now()
);
create function public.new_year_touch() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=clock_timestamp(); return new; end $$;
create trigger new_year_updated before update on public.new_year_wishes
 for each row execute function public.new_year_touch();
create function public.new_year_queue() returns trigger language plpgsql set search_path='' as $$
begin
 insert into public.new_year_cleanup(path) values(old.storage_path) on conflict do nothing;
 return old;
end $$;
create trigger new_year_removed after delete on public.new_year_wish_photos
 for each row execute function public.new_year_queue();
alter table public.new_year_creators enable row level security;
alter table public.new_year_wishes enable row level security;
alter table public.new_year_wish_photos enable row level security;
alter table public.new_year_cleanup enable row level security;
revoke all on public.new_year_creators,public.new_year_wishes,public.new_year_wish_photos,public.new_year_cleanup from public,anon,authenticated;
-- No permissive client policies. Only the server's database connection may access rows.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('new-year-wish-photos','new-year-wish-photos',false,900000,array['image/jpeg','image/png','image/webp']);
create policy new_year_server_only on storage.objects as restrictive for all to anon, authenticated
 using(bucket_id <> 'new-year-wish-photos') with check(bucket_id <> 'new-year-wish-photos');
commit;
