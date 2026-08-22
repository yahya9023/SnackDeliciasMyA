-- Keep only the newest 500 WhatsApp analytics events.

create or replace function public.lock_product_whatsapp_clicks_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  lock table public.product_whatsapp_clicks in exclusive mode;
  return new;
end;
$$;

create or replace function public.trim_product_whatsapp_clicks()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.product_whatsapp_clicks
  where id in (
    select id
    from public.product_whatsapp_clicks
    order by created_at desc, id desc
    offset 500
  );
  return null;
end;
$$;

revoke all on function public.lock_product_whatsapp_clicks_insert() from public;
revoke all on function public.trim_product_whatsapp_clicks() from public;

drop trigger if exists product_whatsapp_clicks_lock_insert on public.product_whatsapp_clicks;
create trigger product_whatsapp_clicks_lock_insert
before insert on public.product_whatsapp_clicks
for each row execute function public.lock_product_whatsapp_clicks_insert();

drop trigger if exists product_whatsapp_clicks_trim_after_insert on public.product_whatsapp_clicks;
create trigger product_whatsapp_clicks_trim_after_insert
after insert on public.product_whatsapp_clicks
for each row execute function public.trim_product_whatsapp_clicks();

delete from public.product_whatsapp_clicks
where id in (
  select id
  from public.product_whatsapp_clicks
  order by created_at desc, id desc
  offset 500
);