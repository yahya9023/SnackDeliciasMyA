create table if not exists public.product_whatsapp_clicks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists product_whatsapp_clicks_product_id_idx
on public.product_whatsapp_clicks(product_id);

create index if not exists product_whatsapp_clicks_created_at_idx
on public.product_whatsapp_clicks(created_at desc);

alter table public.product_whatsapp_clicks enable row level security;

-- Only server-side flows should insert these events. Public users may trigger them
-- through a validated action, but they should not inherit broad read/update/delete access.
drop policy if exists product_whatsapp_clicks_public_insert on public.product_whatsapp_clicks;
create policy product_whatsapp_clicks_public_insert
on public.product_whatsapp_clicks for insert
to anon, authenticated
with check (
  product_id is not null
  and exists (
    select 1
    from public.products p
    where p.id = product_whatsapp_clicks.product_id
      and p.available = true
  )
);

drop policy if exists product_whatsapp_clicks_admin_all on public.product_whatsapp_clicks;
create policy product_whatsapp_clicks_admin_all
on public.product_whatsapp_clicks for all
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());
