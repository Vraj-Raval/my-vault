# My Vault plan

## Purpose

Build a private, practical place to manage everyday life: money, work, personal tasks, notes, goals, career, and bike ownership. The app should make it easy to see what needs attention today and keep related information connected.

## Progress as of 19 December 2026

**Phase 1 is complete. Phase 2 is implemented and tested in isolation.** Phase 3 is implemented. Supabase migrations through Phase 3 are applied. Live-account verification remains open.

| Area | Current state |
| --- | --- |
| Today | Shows upcoming tasks, calendar reminders and monthly money totals. |
| Tasks and projects | Supports project grouping, due dates, priorities and daily, weekly or monthly recurrence. |
| Notes | Supports tags, search and links to tasks, projects and events. Markdown is stored as text. |
| Calendar | Shows saved events and open task deadlines. Reminders appear while Today is open. |
| Money | Tracks income, expenses and monthly category budgets. Totals are separate for INR, USD, EUR and GBP. |
| Backup and restore | Exports five record types. Same-account imports preview files up to 10 MB and skip existing IDs. |

The production build, TypeScript and focused Biome checks passed. Chrome and PostgreSQL tests used simulated authentication and isolated data. A seven-record restore succeeded, and repeating it added zero duplicates. Repository lint reported three warnings. The full Biome check reported 280 formatting errors.

See the [verification report and screenshots](docs/phase-1-verification.md) and [Supabase setup](docs/backend-setup.md).

Other dashboard screens still contain template data. Use them as layout references until their workflows are connected to personal records.

## Mandatory component rule

Use only UI components and layout pieces already present in the template. Do not bring in components from outside libraries, install or generate new components, or create custom UI components. Assemble new screens from the existing template components. If a feature needs a component the template does not provide, discuss that gap with the user before implementation.

## Product areas

| Area | Scope |
| --- | --- |
| Today | Tasks due, upcoming events and renewals, bills, and a money snapshot. |
| Tasks & Projects | Personal and work tasks, priorities, due dates, recurring tasks, and project grouping. |
| Notes | Quick capture, rich text or Markdown, tags, search, and links to related records. Include meeting notes, ideas, and journal entries. |
| Calendar | Events, appointments, interviews, task deadlines, and reminders in one timeline. |
| Money | Salary and other income, expenses, monthly budgets, savings goals, and subscriptions. |
| Goals & Wishlist | Life goals, milestones, target dates, desired purchases and experiences, and estimated costs. |
| Career | Job applications, status, company and role details, interviews, contacts, follow-ups, and resume versions. |
| My Ride | Bike profile, odometer, service history, fuel log, maintenance costs, documents, and renewal reminders. |
| Habits & Routines | Habits with flexible frequency and a simple progress history. |
| Learning | Books, courses, skills, progress, and related notes. |
| Life Admin | Important documents, contacts, appointments, and renewals. |
| Weekly Review | Completed and overdue work, spending, upcoming events, and next week's priorities. |

## Build order

### Phase 1: Useful every day

1. Establish persistent data storage and a simple way to back up and export personal data. The first release uses hosted Supabase storage.
2. Build Tasks & Projects, Notes, and Calendar with quick capture, search, and basic reminders.
3. Build Money with manual income and expense entry, monthly budget categories, and a clear balance summary.
4. Replace the sample default dashboard with Today, drawing from those real records.

**Done when:** A user can add, edit, find, and remove records in each area; data survives a restart; Today accurately shows upcoming items; and the app works on phone and desktop.

### Phase 2: Plans and commitments

1. Add Goals & Wishlist, including milestones and optional links to savings goals or tasks.
2. Add Career with an application pipeline, interview events, follow-up tasks, and attached resume references.
3. Add My Ride with a bike profile, odometer entries, service records, fuel entries, and reminders based on date or km reading.
4. Add subscriptions and document renewals to Money and Life Admin.

**Done when:** Related records appear in Today and Calendar, and their costs appear in Money without duplicate manual entry.

### Phase 3: Reflection and growth

1. Add Habits & Routines and Learning.
2. Add Weekly Review with a short summary and space to set the next week's priorities.
3. Improve reports only after enough real data exists to make them useful.

## Connections between areas

- A task, note, or calendar event can link to a goal, project, job application, or bike service.
- A job interview creates or links to a calendar event; a follow-up can become a task.
- A bike service or fuel entry can create a Money expense and update the bike's history.
- A wishlist item can link to a savings goal and show progress toward its target amount.
- Renewals and recurring bills appear in Today before they are due.
- Use one shared record for a connected item where practical, so editing it in one place updates the others.

## My Ride details

- **Bike profile:** Make, model, year, registration details, purchase date, and current odometer.
- **Service log:** Date, odometer, work done, garage, cost, notes, and receipt.
- **Reminders:** Insurance, PUC, warranty, registration or document renewals, and maintenance due by date or odometer. Let the user enter intervals from their own bike manual; do not assume a universal service interval.
- **Fuel log:** Date, odometer, quantity, price, and optional mileage trend.
- **Costs:** Fuel, repairs, insurance, and accessories, connected to Money.
- **Documents:** Policy, registration, invoices, and roadside assistance information.

## Design and data principles

- Keep entry quick: a task, note, expense, or odometer reading should take only a few steps to add.
- Make Today focused on actions and upcoming dates rather than filling it with every metric.
- Support search and filtering across growing lists.
- Protect sensitive financial, career, and document data with appropriate access controls when storage and deployment are chosen.
- Provide backup/export and a way to restore or move data before relying on the app for important records.
- Use the existing dashboard shell and responsive design; replace template navigation and sample content gradually as real sections are built.
- Check the template's available components before designing each screen so every feature follows the mandatory component rule.

## Backend direction

Use the existing Next.js application for server logic and Supabase for PostgreSQL, sign-in, and private file storage. Keep schema changes in `supabase/migrations/`. See `docs/backend-setup.md` for the setup steps and current connection status.

The initial Supabase migration is applied. Registration, login, and logout have been confirmed in the running app.

### Phase 1 implementation status

- Tasks and Notes have account-scoped create, read, edit, delete, search, and filter workflows. Notes preserve Markdown as text. Productivity links to the four most recently updated notes.
- Today shows unfinished tasks that are overdue, due today, due in the following seven days, or unscheduled.
- The JSON export includes tasks, projects, notes, calendar events and money entries. Backup and restore previews same-account exports and restores missing records without overwriting existing IDs.
- The projects, recurrence and calendar migrations are applied. Completing a repeating task schedules its next daily, weekly or monthly occurrence.
- Calendar supports event creation, search, editing and deletion. Open task deadlines link to Tasks. Today displays upcoming events with optional in-app reminders at the start or 15 minutes, one hour or 24 hours beforehand.
- Money uses the Finance route for manual income, expenses and monthly category limits. Today shows income, expenses and net balance for the current month by currency. INR is the initial selection. USD, EUR and GBP are also supported without conversion.
- Notes can link to one task, project and calendar event each. Linked names are searchable. Deleting a linked record keeps the note.
- The isolated Chrome and PostgreSQL verification results and limitations are in [Phase 1 verification](docs/phase-1-verification.md).

## Phase 2 implementation status

Goals & Wishlist uses `/dashboard/goals`. Items support an optional task link, a target date, a cost estimate and manually tracked savings. Enter one milestone per line and prefix completed steps with `[x]`. Active dates appear in Calendar. Today includes overdue targets and those due through the next seven days. Version 6 backups include goals and their milestones.

Career uses `/dashboard/career`. Applications are grouped by stage and link to one existing interview event and one follow-up task. Resume references accept version names or HTTPS links. Version 7 backups add applications.

My Ride uses `/dashboard/my-ride` with one profile per account. The highest recorded odometer reading drives kilometre reminders. Dates appear in Calendar and Today. Fuel, service and other bike costs flow directly into Money. Receipts and documents use references or HTTPS links. Version 8 backups store each bike record once.

Life Admin uses `/dashboard/life-admin` for subscriptions and document renewals. Money links directly to the subscription list. Active schedules appear on Calendar and in Today when overdue or due within seven days. Confirm a payment to record one expense and advance the schedule. Past expenses remain in Money when a schedule is deleted. Document references accept names or HTTPS links. Version 9 backups include renewal schedules.

## Phase 3 implementation status

- Habits & Routines at `/dashboard/habits` supports one to seven check-ins per week, one per day. Select a day to toggle its check-in. Today also supports check-in and undo. Historical weeks use current targets.
- Learning at `/dashboard/learning` tracks books, courses and skills. Set progress manually, capture a next step and optionally link an existing note.
- Weekly Review at `/dashboard/weekly-review` groups completed tasks, still-open overdue tasks, spending by currency, habit progress and next week's calendar. Saved reflections and priorities are per week. Summaries reflect current records and can change after edits.
- Habit dates and reviews use Monday through Sunday in India time. Version 10 exports include habits, check-ins, learning items and weekly reviews. Restore accepts versions 1 through 10.

## UI redesign progress — 19 December 2026

- Reorganized sidebar navigation around personal workflows and grouped template examples into expandable sections. Updated search, quick actions, authentication and error screens.
- Updated Today with linked metrics, cash flow, an agenda and habit check-ins. Tasks now puts the list first on mobile. Notes includes tag shortcuts and linked-record counts.
- Added a stage board to Career, spending and budget summaries to Money, milestone tracking to Goals and a weekly activity view to Habits. Updated Calendar, My Ride, Life Admin, Learning, Weekly Review and backup layouts.
- Adapted the template dashboards, admin tables, Mail and Chat. Reused existing components and theme presets without adding dependencies or changing the database schema.
- Reviewed selected desktop and dark-mode mobile screens using simulated records. Fixed the Career grid and Today’s overdue badge contrast during review. See the [screenshot gallery](docs/screenshots/redesign/README.md).

## Next steps

- [ ] Run build and lint when requested. Check remaining screens, theme presets and keyboard navigation on desktop and mobile.

- [ ] Verify Phase 3 on desktop and mobile, including version 10 restore and replay.

- [ ] Verify signed-in workflows and a backup round trip with a dedicated hosted test account on desktop and mobile.
- [ ] Review the three lint warnings and handle repository-wide formatting separately.
- [x] Verify Phase 2 workflows and version 9 backups in isolation. See the [verification report](docs/phase-2-verification.md).

## Open decisions

- Decide whether to add a device lock alongside email and password sign-in.
- Decide whether reminders should also reach email or devices.
- Choose between private uploads and external links for document workflows.
- Decide whether to save a preferred currency and locale per account. Money currently opens in INR.
