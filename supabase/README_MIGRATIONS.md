# Supabase SQL Structure

## Fresh Setup (recommended)
1. Run schema:
   - `supabase/migrations/202603090001_master_schema.sql`
2. (Optional) Run seed data:
   - `supabase/seed.sql`

## Folders
- `supabase/migrations/`
  - Contains only schema migrations required for fresh install.
- `supabase/manual-patches/`
  - Optional one-off data fixes/backfills for legacy databases.
- `supabase/legacy-migrations/`
  - Historical incremental migrations kept for reference.

## Notes
- `seed.sql` is intentionally separate from schema migration.
- Manual patches are not meant to run automatically in fresh environments.
