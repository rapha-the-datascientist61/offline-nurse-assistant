@AGENTS.md

# Offline Nurse Assistant — Project Conventions

This file is loaded by Claude Code on every session. Read it before changing code.

## What this app is

An offline-first clinic EMR for nurses on low-end Android devices. The local SQLite
database is the **source of truth**. Anything online (future sync) is best-effort.

## Architectural rules (do not break)

1. **DB is the source of truth.** Screens never call SQLite directly. They go
   through a service in `src/services/`. Services own all SQL.
2. **Every write sets `sync_status = 'pending'`.** A future sync worker flips it
   to `'synced'` or `'failed'`.
3. **Migrations are append-only and numbered.** New schema changes add a new
   file in `src/database/schema/NNN_*.ts` and a new entry in `MIGRATIONS` in
   `src/database/migrations.ts`. **Never** edit an already-applied migration.
4. **Reusable components live in `src/components/` only if used by ≥ 2 screens.**
   Screen-specific UI stays in the screen file.
5. **All async DB calls go through a service** that returns typed domain
   objects, not raw rows.
6. **No hard-coded colors / spacing / font sizes in components.** Pull from
   `src/theme`. Add a new token if you need a new value.
7. **Accessibility minimums:** touch targets ≥ 48dp, body text ≥ 16sp. The
   `Button` and `Input` primitives already enforce this — use them.
8. **README.md is revised at the end of every module** so the next module
   starts with an accurate map of current state.

## Folder map

```
src/
├── components/   reusable UI primitives (Button, Input, Card, Screen, SyncBadge, …)
├── screens/      one file per screen
├── navigation/   React Navigation stack + typed param list
├── database/     SQLite client, migration runner, schema/
├── hooks/        React hooks (e.g. useDatabaseInit)
├── services/     all SQL lives here; screens import services, not the DB
├── sync/         sync engine (client + orchestrator + React Context provider)
├── utils/        tiny helpers (date, id, logger)
├── types/        shared TypeScript types
├── constants/    app-wide constants (DB name, SYNC_BASE_URL, etc.)
└── theme/        colors, spacing, typography, radius
```

## Module roadmap

| #  | Module       | Status   | Scope                                                         |
|----|--------------|----------|---------------------------------------------------------------|
| 1  | Foundation   | **done** | scaffold, SQLite + migrations, theme, navigation, reusable UI |
| 2  | Patient CRUD | **done** | list/search/sort, add/edit form, detail, soft delete, codes   |
| 3  | Clinical     | **done** | visits + vitals (normalized), abnormal highlighting, quick vitals |
| 4  | Sync engine  | **done** | push pending rows to mock json-server; LWW conflicts; status UI |
| 5  | Reports      | **done** | daily summary + CSV share + custom icon/splash + eas.json     |

Exact scope of M3–M5 is decided when we get there; treat the roadmap as a
compass, not a contract.

## Before you code (checklist)

- Read `README.md` so you know what's already shipped.
- If you're adding a table or column, write a new numbered migration; do not
  edit an existing one.
- If you're adding a screen, register it in
  `src/navigation/types.ts` (`RootStackParamList`) AND in
  `src/navigation/RootNavigator.tsx`.
- If a value would be repeated in two places, put it in `src/theme` or
  `src/constants`.

## When a module finishes

1. Update `README.md` — what now works, what's next.
2. Update the module table above (mark current as done, next as next).
3. Make sure `npx tsc --noEmit` passes.
