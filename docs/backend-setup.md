# Backend setup

## Chosen stack

- Next.js Server Actions and Server Components for application logic.
- Supabase PostgreSQL for data, Auth for sign-in, and a private Storage bucket for files.
- Zod for validating input (already in this project).
- No separate Express or Nest server is needed for the first release.

The first migration creates private `tasks` and `notes` tables. Other areas in `plan.md` will get migrations when their workflows are built. Each table uses Row Level Security so a signed-in account can access only its own rows. The `private-files` bucket permits access only to files in a path beginning with the account's user ID.

## Phase 2 deployment

Migration `20261219000000_goals.sql` is applied to My Vault production. The migration adds an account-scoped goals table and extends the restore function. The previous app can still submit version 5 restores. The updated app accepts export versions 1 through 6.

Deleting a task clears its goal links. Savings amounts are tracked separately from transactions. Active target dates are read directly from goals, so editing a target does not create duplicate events.

Career migration `20261219010000_career.sql` is applied to My Vault production. It adds the private applications table and a version 7 restore function that restores linked tasks and events before applications. Deleting a linked record clears its reference on the application.

My Ride migration `20261219020000_my_ride.sql` is applied to My Vault production. It adds account-scoped bike records and version 8 restore support. The app reads bike costs directly for Money. A second bike profile with a different ID conflicts on restore. Resolve that conflict before retrying the import.

Life Admin migration `20261219030000_renewals.sql` is applied to My Vault production. It creates private renewal schedules, the transactional `complete_renewal` function and version 9 restore support. Confirmation records expenses only for schedules with a cost. A stale schedule version prevents duplicate submissions. No background job or external payment service is involved.

Migration `20261219040000_phase_three.sql` is applied to My Vault production. It adds private habits, daily check-ins, learning items and weekly reviews. Removing a habit deletes its check-ins. Removing a note clears the link on a learning item. The version 10 restore function restores the older sections first in the same transaction. Conflicting check-ins or reviews for the same date with different IDs cause a rollback.

## Current status

- Migration 20261218040000_note_links_and_restore.sql is applied. Account-scoped foreign keys link notes to projects, tasks and events. The restore_vault function runs as the signed-in user with row security and restores missing IDs in one transaction.

- The Money migration is applied. The money_entries table stores amounts in hundredths of the chosen currency. Owner-only policies cover transactions and budgets. Each category has at most one budget per account, currency and month.

- The projects and recurrence migration and calendar events migration are applied to the linked My Vault project. Projects and events use owner-only row policies. The database schedules the next occurrence on completion. Event reminders are displayed in Today while the page is open.

- The Supabase npm packages, cookie-based client helpers, session-refresh proxy, and email/password server actions are present in the repository.
- The local app is configured for project `bffhymgucaniloncvkvk` in the ignored `.env.local` file using its URL and publishable key. The initial migration was applied to this project on 2026-12-18.
- The template's existing login and registration forms now use Supabase Auth. The dashboard requires a verified session, and the account menu signs out.
- The owner confirmed that registration, login, and logout work in the running app. Email confirmation was not separately confirmed.

## Connect a Supabase project

1. Create a Supabase project and enable email/password sign-in in its Auth settings.
2. The installed `@supabase/supabase-js` and `@supabase/ssr` packages are recorded in `package.json` and `package-lock.json`.
3. The local `.env.local` is configured. For another environment, copy `.env.example` and fill in the project URL and **publishable** key from the project's Connect dialog. Do not put a secret or service-role key in a `NEXT_PUBLIC_` variable.
4. The CLI was linked and the initial migration was pushed to the hosted project. Keep all later schema changes in migration files.
5. The browser client, server client, Next.js `proxy.ts`, and email/password server actions are in place. Verify identity with `auth.getClaims()` inside every new server entry point that reads or changes private data. The proxy refreshes sessions; it is not the only authorization check.
6. In Supabase Authentication > URL Configuration, set the Site URL to `http://localhost:3000` for local development and allow `http://localhost:3000/auth/confirm` as a redirect URL. For deployment, add the deployed URL and update `NEXT_PUBLIC_SITE_URL`. The confirmation route accepts both code and token-hash links.
7. Optional: In Supabase Authentication > Emails, change the Confirm signup template link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` so confirmation can work across browsers.
8. Add the same URL and publishable key to the deployment environment. Keep the bucket private and store files at `<user-id>/<file-name>`.

The app now has its project configuration, database migration, and auth wiring. Check the Supabase Auth URL settings before trying email registration.

### Windows PowerShell commands used for step 4

```powershell
Set-Location 'D:\pr\my vault\my-vault-frontend'
npm.cmd install --save-dev supabase
npx.cmd supabase init
npx.cmd supabase login
npx.cmd supabase link --project-ref bffhymgucaniloncvkvk
npx.cmd supabase db push --remote
```

Read the `Target:` line before confirming the push. It must name project `bffhymgucaniloncvkvk`. The `--remote` flag matters: current Supabase CLI versions target the local stack by default for `db push`.

## Reference

- [Supabase Next.js authentication](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs)
- [Supabase migrations](https://supabase.com/docs/guides/deployment/database-migrations)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Next.js data security](https://nextjs.org/docs/app/guides/data-security)
