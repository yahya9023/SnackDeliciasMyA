# Backend domain foundation

This folder contains the application contracts that will later be backed by Supabase. It intentionally has no client, credentials, network calls, or authentication logic yet.

- `types.ts` defines the persistent entities and workflow statuses.
- `repositories.ts` defines the operations a Supabase implementation will provide.
- `menu-adapter.ts` maps the current in-memory menu to the database-oriented `Product` and `Category` shapes without deleting the existing source data.

The current `MenuProduct` data remains the homepage source until a future repository is connected. Prices are represented as integer cents in the domain layer so calculations do not depend on floating-point currency values.
