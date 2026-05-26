# Offline Nurse Assistant

Offline-first clinic EMR for nurses on low-end Android devices. The local SQLite
database is the source of truth — the app works fully without internet.

> **Project status:** All 5 modules shipped. The app is ready for `eas build`.

---

## What works today (Modules 1–5)

**Foundation (M1):**
- Expo SDK 56 + React Native + strict TypeScript scaffold
- SQLite (`expo-sqlite`) with WAL journaling, foreign keys on
- Append-only migration runner (`PRAGMA user_version`)
- Healthcare-friendly theme tokens (colors / spacing / radius / typography)
- Reusable primitives: `Button`, `Input`, `Card`, `Screen`, `LoadingState`, `ErrorState`
- React Navigation native-stack with typed param list
- Bootstrap state machine in [App.tsx](./App.tsx) (`initializing → ready | error` with retry)

**Patient register (M2):**
- List screen with debounced search, A–Z / Recent sort, pull-to-refresh, initials avatars, age from DOB, FAB to add
- Add/edit form with validation + native date picker
- Duplicate-name warning with override
- Patient detail screen with edit / delete
- Soft delete via `deleted_at`
- Auto-generated patient code `PT-0001`
- New primitives: `Avatar`, `ConfirmDialog`, `EmptyState`, `FAB`, `SearchBar`, `GenderPicker`, `DateField`, `DetailRow`
- Hooks: `useDebouncedValue`, `usePatients`, `usePatient`

**Clinical data (M3):**
- **Visit timeline** on patient detail — recent visits, most-recent-first, with code + date + chief complaint + vitals summary
- **New visit** form (visit date, chief complaint, free-text notes)
- **Visit detail** screen with multiple vitals cards (each is one measurement set with its own timestamp) + edit/delete buttons
- **Vitals form** capturing BP (systolic/diastolic), pulse, temperature (°C), SpO₂ (%), respiratory rate, weight (kg), height (cm), notes
- **Abnormal-value highlighting** — out-of-range readings render in red with a small `!` badge (uses adult reference ranges; clinical judgment lives with the nurse)
- **Quick vitals** button on patient detail — auto-creates a visit titled "Vitals check" and jumps straight to the vitals form
- **Soft-delete cascade** — deleting a visit also soft-deletes its vitals in one transaction
- Auto-generated visit code `V-0001`
- New primitives: `VitalRow`, `BpRow`, `VisitListItem`
- New hooks: `useVisitsByPatient`, `useVisit`
- New service: `visitService` (visits + vitals CRUD)
- New util: `vitals.ts` (reference ranges + formatters)

**Sync engine (M4):**
- **"Sync now" button** on Home + global header badge on every screen (`3 pending` / `Syncing…` / `Synced` / `Sync failed`)
- **Per-row dot** on patient & visit lists indicating which records aren't pushed yet (orange = pending, red = failed)
- **Push-only sync** of patients, visits, and vitals in FK order (patients → visits → vitals)
- **Last-write-wins** conflict resolution by `updated_at` (server's newer copy gets pulled down; otherwise local wins)
- **Soft-deletes propagate** — rows with `deleted_at` populated are still pushed so the server keeps the tombstone
- **Failed rows** are marked `sync_status='failed'` and retried on the next manual sync (no in-run retries)
- **Last-sync timestamp** stored in `meta(key='last_sync_at')` — surfaced in the Home sync card
- 10-second per-request timeout via `AbortController`
- New `src/sync/` folder: `syncClient.ts` (fetch wrapper), `syncEngine.ts` (orchestrator), `SyncContext.tsx` (Provider + `useSync()`)
- New service: `syncService` (all sync SQL)
- New components: `SyncBadge` (header pill), `SyncDot` (per-row indicator)

**Daily summary & shipping polish (M5):**
- **Daily summary screen** reached from the Home "Today's summary" card. Date picker defaults to today; pick any past day to review what happened.
- **Three stat tiles** at the top: patients seen, visits, abnormal-vitals count.
- **Visit list** for the selected day with patient name, time, vitals summary, and a red `!` badge on visits with any abnormal reading. Tap to jump to the visit detail.
- **Share CSV** — generates `daily-summary-YYYY-MM-DD.csv` (UTF-8 BOM + CRLF, Excel-safe) and opens the OS share sheet via `expo-sharing` so you can mail/Drive/WhatsApp the file.
- **Custom "ONA" monogram icon, splash screen, and adaptive icon** in the teal primary — no more Expo default branding.
- **Android package ID** set to `com.frizzymoza.nurseassistant`, version 1.0.0, `versionCode: 1`.
- **`eas.json`** with `development` / `preview` / `production` profiles ready for `eas build`.
- New service: `reportService` (read-only daily summary queries).
- New hook: `useDailySummary`.
- New components: `StatTile`.
- New utils: `csv.ts` (pure CSV builder + escaper), `export.ts` (`shareCsv` wrapper around expo-sharing/expo-file-system), extended `date.ts` (`todayIsoDate`, `startOfDayIso`, `endOfDayIso`, `formatDateLong`, `formatTime`).

## How to run

```bash
cd offline-nurse-assistant
npm install
npx expo start --android
```

Requires an Android device with Expo Go (or an Android emulator). On first launch
the app creates the SQLite database and applies migrations 001 → 003.

### Mock sync server (for Module 4)

On your laptop (same wifi as the phone), run:

```bash
cd offline-nurse-assistant
npx json-server --watch sync-db.json --host 0.0.0.0 --port 3000
```

…with an initial `sync-db.json`:

```json
{ "patients": [], "visits": [], "vitals": [] }
```

Then update `SYNC_BASE_URL` in [src/constants/app.ts](./src/constants/app.ts) to
your laptop's LAN IP (e.g. `http://192.168.1.42:3000`). Find it with `ipconfig`
on Windows or `ifconfig` on macOS.

### Building an APK

The app is ready for EAS Build. From this folder:

```bash
# Log in once (creates an Expo account if needed)
npx eas login

# Build a side-loadable APK (good for installing directly on test phones)
npx eas build -p android --profile preview

# Build a Play-Store-ready AAB
npx eas build -p android --profile production
```

`preview` produces an `.apk` you can sideload; `production` produces an `.aab`
bundle for the Play Store. EAS prints a download link when the build finishes.

### Regenerating the app icon

The PNG icons in `assets/` are derived from `assets/icon.svg` and
`assets/icon-foreground.svg`. Edit the SVGs and then run:

```bash
npm run icon:generate
```

This rasterises all five PNGs (`icon.png`, `splash-icon.png`, and the three
Android adaptive layers) via `@resvg/resvg-js`. Commit the regenerated PNGs.

## Tech stack

| Concern        | Library / approach                                  |
|----------------|------------------------------------------------------|
| Framework      | Expo SDK 56 (managed)                                |
| Language       | TypeScript (strict mode)                             |
| Local DB       | `expo-sqlite` (async API)                            |
| Navigation     | `@react-navigation/native` + `native-stack`          |
| Date picker    | `@react-native-community/datetimepicker`             |
| State          | React Context + hooks (no global store yet)          |
| IDs            | UUID v4 via `expo-crypto`                            |

## Folder layout

```
src/
├── components/   reusable UI primitives (19 components after M5)
├── screens/      Home + Patient list/form/detail + Visit form/detail + Vitals form + Reports
├── navigation/   stack + typed param list (8 routes)
├── database/     SQLite client, migration runner, schema/ (3 migrations)
├── hooks/        useDatabaseInit, useDebouncedValue, usePatients, usePatient, useVisitsByPatient, useVisit, useDailySummary
├── services/     all SQL lives here (patientService + visitService + syncService + reportService)
├── sync/         sync engine: client, engine, React Context provider
├── utils/        date, id, logger, age, initials, avatarColor, validate, vitals, csv, export
├── types/        shared types (patient + visit + sync + database)
├── constants/    DB name, schema version, app name, SYNC_BASE_URL
└── theme/        design tokens

assets/           icon.svg + icon-foreground.svg + their generated PNGs
scripts/          generate-icon.mjs (SVG → PNG via @resvg/resvg-js)
eas.json          EAS Build profiles
```

## Database schema (current)

`patients` — see Module 2 for full layout (id, code, full_name, gender, dob, phone, address, timestamps, deleted_at, sync_status).

`visits`
```
id              TEXT PRIMARY KEY
code            TEXT UNIQUE              (V-0001, V-0002 …)
patient_id      TEXT NOT NULL  FK → patients(id)
visit_date      TEXT NOT NULL  (ISO datetime)
chief_complaint TEXT
notes           TEXT
created_at      TEXT NOT NULL
updated_at      TEXT NOT NULL
deleted_at      TEXT
sync_status     TEXT NOT NULL DEFAULT 'pending' (pending|synced|failed)
```
Indexes: `idx_visits_code` (unique), `idx_visits_patient`, `idx_visits_visit_date`, `idx_visits_deleted_at`.

`vitals`
```
id                TEXT PRIMARY KEY
visit_id          TEXT NOT NULL  FK → visits(id)
measured_at       TEXT NOT NULL  (ISO datetime)
systolic          INTEGER  -- mmHg
diastolic         INTEGER  -- mmHg
pulse             INTEGER  -- bpm
temperature_c     REAL     -- °C
spo2              INTEGER  -- %
respiratory_rate  INTEGER  -- /min
weight_kg         REAL
height_cm         REAL
notes             TEXT
created_at        TEXT NOT NULL
updated_at        TEXT NOT NULL
deleted_at        TEXT
sync_status       TEXT NOT NULL DEFAULT 'pending' (pending|synced|failed)
```
Indexes: `idx_vitals_visit`, `idx_vitals_deleted_at`.

`meta` — key/value table for counters (`patient_code_counter`, `visit_code_counter`).

## Module roadmap

| #  | Module           | Status         |
|----|------------------|----------------|
| 1  | Foundation       | **shipped**    |
| 2  | Patient CRUD     | **shipped**    |
| 3  | Clinical data    | **shipped**    |
| 4  | Sync engine      | **shipped**    |
| 5  | Reports / polish | **shipped**    |

See [`CLAUDE.md`](./CLAUDE.md) for the project conventions every module must follow.
