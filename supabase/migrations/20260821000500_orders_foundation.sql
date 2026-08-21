-- Snack Delicias MyA: orders foundation
-- Evolves the existing orders/order_items/payments tables.
-- No orders, customers, payments, or seed data are inserted.

-- Payment status remains separate from order status and supports all planned states.
alter type public.payment_status add value if not exists 'cancelled';

do $$
begin
  create type public.order_source as enum ('website', 'whatsapp');
exception
  when duplicate_object then null;
end $$;

alter table public.orders
  add column if not exists order_reference text,
  add column if not exists source public.order_source not null default 'website',
  add column if not exists payment_status public.payment_status not null default 'pending';

-- Existing rows, if any, receive stable references before the constraint is added.
update public.orders
set order_reference = 'SD-' || upper(substr(replace(id::text, '-', ''), 1, 10))
where order_reference is null;

alter table public.orders
  alter column order_reference set default ('SD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  alter column order_reference set not null;

create unique index if not exists orders_order_reference_key
  on public.orders(order_reference);

create index if not exists orders_source_status_idx
  on public.orders(source, status, created_at desc);

create index if not exists orders_payment_status_idx
  on public.orders(payment_status, created_at desc);

-- Keep payment/order status concepts explicit. Website orders begin pending/pending;
-- WhatsApp records may be managed manually without implying online payment.
comment on column public.orders.source is 'Origin of the recorded order: website or whatsapp. Never inferred.';
comment on column public.orders.payment_status is 'Payment lifecycle, independent from order.status.';
comment on column public.order_items.product_name_es is 'Spanish product snapshot at order creation.';
comment on column public.order_items.product_name_ar is 'Arabic product snapshot at order creation.';
comment on column public.order_items.unit_price_cents is 'Unit price snapshot at order creation.';
comment on column public.order_items.subtotal_cents is 'Quantity multiplied by unit price snapshot.';

-- Orders and payments remain private. The browser may not mark payments paid,
-- refunded, or cancelled, and may not advance an order through fulfillment.
drop policy if exists orders_admin_all on public.orders;
drop policy if exists order_items_admin_all on public.order_items;
drop policy if exists payments_admin_all on public.payments;

create policy orders_admin_read
on public.orders for select
to authenticated
using (public.is_active_admin());

create policy orders_admin_create_pending
on public.orders for insert
to authenticated
with check (
  public.is_active_admin()
  and status = 'pending'
  and payment_status = 'pending'
);

create policy orders_admin_update
on public.orders for update
to authenticated
using (public.is_active_admin())
with check (public.is_active_admin());

create policy order_items_admin_read
on public.order_items for select
to authenticated
using (public.is_active_admin());

create policy order_items_admin_create
on public.order_items for insert
to authenticated
with check (public.is_active_admin());

create policy payments_admin_read
on public.payments for select
to authenticated
using (public.is_active_admin());

create or replace function public.protect_order_state_changes()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.role() <> 'service_role' then
    if new.payment_status <> old.payment_status then
      raise exception 'payment status changes require a trusted server-side payment flow';
    end if;
    if new.status <> old.status and new.status not in ('cancelled') then
      raise exception 'order confirmation and fulfillment changes require a trusted server-side flow';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_order_state_changes on public.orders;
create trigger protect_order_state_changes
before update on public.orders
for each row execute function public.protect_order_state_changes();

-- No public order policies are added here. Website creation and payment webhooks
-- must later use validated server-side flows; WhatsApp records can start pending.
