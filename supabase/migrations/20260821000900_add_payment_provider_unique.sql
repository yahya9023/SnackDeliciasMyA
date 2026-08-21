-- Snack Delicias MyA: support idempotent Stripe payment upserts.
-- provider_payment_id remains nullable for manual or non-Stripe payments.

create unique index if not exists payments_provider_payment_id_key
  on public.payments(provider, provider_payment_id)
  where provider_payment_id is not null;
