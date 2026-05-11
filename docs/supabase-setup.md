# Supabase Backend Setup

This project now includes a Supabase backend scaffold covering:
- Postgres schema + migrations
- Auth (email/password)
- Storage bucket + policies
- Realtime-enabled tables
- Edge Functions
- RLS policies

## Files
- `supabase/config.toml`
- `supabase/migrations/20260503_init.sql`
- `supabase/functions/companion-reminders/index.ts`
- `supabase/functions/gp-report/index.ts`

## Required env vars
Set these in `.env`:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## Local CLI workflow
1. Install Supabase CLI.
2. Run `npm run supabase:start`.
3. Apply migration: `npm run supabase:db:push`.
4. Serve functions locally: `npm run supabase:functions:serve`.

## What is already wired
- `/api/auth/signup` and `/api/auth/login` now call Supabase Auth when `SUPABASE_URL` and `SUPABASE_ANON_KEY` are set.
- If those env vars are not set, auth falls back to in-memory local mode.

## Notes
- Current cycle/chat/reminder domain logic is still stored in app memory. The schema is ready for migration of those services to Supabase tables.
- `companion-reminders` function currently marks due notifications as delivered; plug in push/email providers next.
