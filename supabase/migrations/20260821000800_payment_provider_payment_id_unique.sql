-- Snack Delicias MyA: unique Stripe provider/payment id for idempotent webhook handling.
-- This is required because the webhook flow updates payments using provider + provider_payment_id,
-- and the same Stripe checkout session may be delivered more than once.

create unique index if not exists payments_provider_provider_payment_id_key
  on public.payments(provider, provider_payment_id)
  where provider_payment_id is not null;
