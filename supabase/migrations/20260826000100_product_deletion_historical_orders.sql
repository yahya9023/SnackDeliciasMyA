-- Allow product deletion without corrupting historical order snapshots.
-- Historical order_items keep their snapshot values while the product reference is cleared.

alter table public.order_items
  alter column product_id drop not null;

-- Drop the legacy strict FK and replace it with SET NULL so historical order rows survive.
do $$
begin
  if exists (
    select 1
    from information_schema.table_constraints
    where constraint_schema = 'public'
      and table_name = 'order_items'
      and constraint_name = 'order_items_product_id_fkey'
  ) then
    alter table public.order_items drop constraint order_items_product_id_fkey;
  end if;
end $$;

alter table public.order_items
  add constraint order_items_product_id_fkey
  foreign key (product_id)
  references public.products(id)
  on delete set null;

comment on column public.order_items.product_id is 'Historical product reference; nullable so deleted products can be retained as order snapshots.';
