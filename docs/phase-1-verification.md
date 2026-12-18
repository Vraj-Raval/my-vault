# Phase 1 verification

## Backup and restore

Open **Backup and restore** in the sidebar. Save a fresh JSON export in a private location. The file is unencrypted and includes financial and personal data. Uploaded files and credentials are excluded.

Choose a JSON export from the same account, up to 10 MB. Preview shows how many records the file contains. Confirm restores missing IDs only. Existing records, including their current links, remain unchanged. An unrelated project or budget with the same unique key can block the import. If a constraint fails, the database rolls back the whole import.

The importer accepts versions 1 through 5. The browser round trip used version 5.

## Results

Chrome ran against an isolated Next.js production build with a local Supabase HTTP test adapter and PostgreSQL via PGlite. Authentication responses were simulated. No real user records were used. The hosted schema migration succeeded. Hosted sign-in and restore were not exercised in this run.

- Created a project, a weekly task, a calendar event with a reminder, three money entries and a note linked to all three scheduling records.
- Verified spending against a monthly category budget and opened the linked calendar event from Notes.
- Exported seven records, cleared the isolated database, rejected an invalid file, previewed the export, restored seven records and repeated the restore with zero additions.
- Checked the restored note on a 390-pixel viewport, completed the recurring task and checked the Today balance.
- PostgreSQL checks covered owner isolation, foreign-account rejection, retaining notes after unlinking, preserving newer edits and rolling back an import with a missing reference.

The production build and TypeScript checks passed. The focused Biome check passed. Repository lint had three warnings. The full repository check reported 280 formatting errors across existing files.

## Screenshots

[Linked notes](screenshots/notes.png) · [Mobile dark mode](screenshots/mobile-notes.png) · [Restore preview](screenshots/backup.png)
