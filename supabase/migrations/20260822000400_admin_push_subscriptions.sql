create table if not exists public.admin_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists admin_push_subscriptions_admin_id_idx on public.admin_push_subscriptions(admin_id);
create index if not exists admin_push_subscriptions_created_at_idx on public.admin_push_subscriptions(created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists admin_push_subscriptions_set_updated_at on public.admin_push_subscriptions;
create trigger admin_push_subscriptions_set_updated_at
before update on public.admin_push_subscriptions
for each row execute function public.set_updated_at();

alter table public.admin_push_subscriptions enable row level security;

drop policy if exists admin_push_subscriptions_self_all on public.admin_push_subscriptions;
create policy admin_push_subscriptions_self_all
on public.admin_push_subscriptions for all
to authenticated
using (admin_id = auth.uid())
with check (admin_id = auth.uid());

revoke all on table public.admin_push_subscriptions from public;
grant select, insert, update, delete on table public.admin_push_subscriptions to authenticated;
