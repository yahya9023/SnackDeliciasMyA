-- Snack Delicias MyA: public business information
create table if not exists public.business_settings (
  id smallint primary key default 1 check (id = 1),
  address text not null default '',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  phone text not null default '',
  opening_hours jsonb not null default '[]'::jsonb,
  social_instagram text not null default '',
  social_facebook text not null default '',
  social_tiktok text not null default '',
  social_whatsapp text not null default '',
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.business_settings (id)
values (1)
on conflict (id) do nothing;

drop trigger if exists business_settings_set_updated_at on public.business_settings;
create trigger business_settings_set_updated_at
before update on public.business_settings
for each row execute function public.set_updated_at();

alter table public.business_settings enable row level security;

drop policy if exists business_settings_public_read on public.business_settings;
create policy business_settings_public_read
on public.business_settings for select
to anon, authenticated
using (true);

drop policy if exists business_settings_admin_all on public.business_settings;
create policy business_settings_admin_all
on public.business_settings for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());
