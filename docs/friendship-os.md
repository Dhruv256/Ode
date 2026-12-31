# Friendship OS v2027.0

Visit /new-year/admin and use Continue with Google for the designated creator. If Clerk is already signed in under another method or account, sign out and return using Google. The dashboard and API independently require an active, non-impersonated Clerk session with a matching verified primary email and verified Google account. The Clerk client must have one active session and report Google as its latest authentication strategy.

Choose the default theme, paste comma-separated names or one per line, and select Add friends. Optional photos and messages can be added before Publish all drafts. Save changes commits edits, including bulk theme changes. Copy all links uses published greetings. Each link is a bearer secret. Anyone who receives a forwarded link can open it until it is unpublished or deleted. Republishing restores the same URL.

## Deployment

Use Ode's existing Vercel project, Node runtime and connected Supabase database. No new environment variables are required when these existing settings are present.

- DATABASE_URL for the server-side Ode PostgreSQL role
- NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)
- NEXT_PUBLIC_CLERK_ENABLED=true, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY from the same Clerk instance with Google enabled
- NEXT_PUBLIC_APP_URL set to the HTTPS production origin
- CRON_SECRET for the existing daily maintenance job

Migration 010 was applied to the connected Ode database on 31 December 2026. For a fresh Supabase environment only, run the following once from the repository with DATABASE_URL configured.

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/010_new_year.sql
```

The new_year_creators table maps Clerk's string subjects to UUIDs. The four new tables use deny-by-default RLS with client privileges revoked. The private bucket has a restrictive policy against both client roles. All persistent reads and writes use the server. Photos are compressed in the browser and stored under random names. A database queue tracks pending uploads and deleted rows. Cleanup runs after edits and deletion, with retries through the existing daily maintenance job. Abandoned reservations expire after one day.

Run npm test and npm run build before deploying main. For the integration check, supply the database and storage variables in the test environment and run `npx vitest run --config vitest.live.config.ts tests/live/new-year.live.ts`. It creates temporary rows and images, tests publication and revocation, then removes the fixtures. Use a development database for routine test runs.

After deployment, verify an anonymous /api/new-year/admin request is rejected, /new-year/cover returns a PNG, and the owner can publish a test greeting, open it in a private window and revoke it. The public preview uses generic artwork so that WhatsApp does not cache a recipient's photos or name.
