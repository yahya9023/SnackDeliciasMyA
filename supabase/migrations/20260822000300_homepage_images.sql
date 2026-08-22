-- Managed images for the three public homepage visual slots.

create table if not exists public.homepage_images (
  id uuid primary key default gen_random_uuid(),
  slot integer not null check (slot in (1, 2, 3)),
  image_url text,
  storage_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (slot)
);

drop trigger if exists homepage_images_set_updated_at on public.homepage_images;
create trigger homepage_images_set_updated_at
before update on public.homepage_images
for each row execute function public.set_updated_at();

alter table public.homepage_images enable row level security;

drop policy if exists homepage_images_public_read on public.homepage_images;
create policy homepage_images_public_read
on public.homepage_images for select
to anon, authenticated
using (true);

drop policy if exists homepage_images_admin_all on public.homepage_images;
create policy homepage_images_admin_all
on public.homepage_images for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'homepage-images',
  'homepage-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists homepage_images_public_read on storage.objects;
create policy homepage_images_public_read
on storage.objects for select
to anon, authenticated
using (bucket_id = 'homepage-images');

drop policy if exists homepage_images_admin_insert on storage.objects;
create policy homepage_images_admin_insert
on storage.objects for insert
to authenticated
with check (bucket_id = 'homepage-images' and public.is_active_admin());

drop policy if exists homepage_images_admin_delete on storage.objects;
create policy homepage_images_admin_delete
on storage.objects for delete
to authenticated
using (bucket_id = 'homepage-images' and public.is_active_admin());