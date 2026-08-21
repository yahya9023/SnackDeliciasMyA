# Supabase foundation

The SQL migration in `migrations/20260821000100_initial_schema.sql` creates the bilingual menu, permanent order history, order-item snapshots, payment tracking, and admin-user tables. It also enables RLS and restricts management data to active records in `admin_users` linked to Supabase Auth users.

## Apply the migration

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Run the complete migration file.
4. In Supabase Auth, create an admin user.
5. Insert that Auth user's UUID and email into `public.admin_users` with the desired role. Do this only through the SQL Editor or a protected server-side operation.
6. Copy `.env.example` to `.env.local` and set the project URL and publishable key. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only and never commit `.env.local`.

Required variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` for future server-only administrative operations

## Auth redirect configuration

In Supabase Dashboard, open **Authentication → URL Configuration** and add this local redirect URL to **Redirect URLs**:

`http://localhost:3000/auth/reset-password`

The application builds the reset redirect from the current browser origin, so no production domain is assumed. Configure the production URL separately when deployment exists.

The current local configuration must use the exact name `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. If an older `NEXT_PUBLIC_SUPABASE_ANON_KEY` entry exists, rename only the variable name while preserving its `sb_publishable_...` value.

No Supabase credentials are configured in this repository, so the migration and live RLS behavior have not been executed against a project yet. No seed data is included; the current in-memory menu remains unchanged until a later import step.
