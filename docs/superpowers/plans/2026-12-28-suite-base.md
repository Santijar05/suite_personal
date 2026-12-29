# Suite Base Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the shared Vite/React foundation for the personal suite, including offline storage, safe backups, themes, shell navigation, PWA packaging, and GitHub Pages deployment.

**Architecture:** A single Vite React TypeScript app uses `src/core` for Dexie, backup validation, and design tokens, `src/shell` for the home/settings experience, and isolated empty screens under each `src/apps/<app>` folder. Backup import parses and validates the complete payload before replacing all tables in one Dexie transaction.

**Tech Stack:** Vite, React, TypeScript, `react-router-dom`, Dexie, `vite-plugin-pwa`, `@fontsource/inter`, `@fontsource/fraunces`, `@fontsource/space-mono`, Vitest, `fake-indexeddb`, and `jsdom` if required by tests.

**Spec:** `docs/MAESTRO.md`, sections Base técnica compartida and Sistema de diseño.

## Global Constraints

- No `.env` files are read or opened.
- No runtime network calls.
- Repository name is `suite_personal`; Vite base, PWA scope, and PWA `start_url` are `/suite_personal/`.
- All colors, fonts, spacing, shadows, radii, and motion durations come from CSS design tokens.
- Each app remains isolated in its own `src/apps/<app>` folder and does not import another app.
- IndexedDB database name is `suite`; schema version 1 includes every table in the master document.
- Import rejects a backup with a greater schema version and leaves existing data unchanged.
- Import replaces all data in one Dexie transaction after full validation and confirmation.

## Review Focus

- A corrupt or structurally incomplete JSON file must be rejected before any table is changed; covered by backup validation tests.
- A future `schemaVersion` must be rejected with a clear message and preserve current records; covered by incompatible-version tests.
- A failed replacement transaction must not leave a partial restore; covered by the transactional import path and database assertions.
- Empty tables and the singleton `sesionActiva` table must round-trip; covered by the all-table fixture.
- The first theme must follow `prefers-color-scheme` while a saved manual theme wins afterward; covered by theme tests or browser verification.

---

### Task 1: Project Scaffold and Backup Tests

**Files:**
- Create: `.gitignore`, `package.json`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/vite-env.d.ts`, ESLint configuration.
- Create: `vitest.config.ts`, `src/core/backup.test.ts`.
- Modify: `package-lock.json` or the package manager lockfile produced by the approved dependencies.

**Interfaces:**
- Produces the app and test commands, `/suite_personal/` Vite base, and the test environment used by later tasks.

- [ ] **Step 1: Create ignore rules and the package/test scaffold**

  Add `.gitignore` entries for `node_modules`, `dist`, `.env*`, and `artifacts`. Create `package.json` and the approved Vite/TypeScript/Vitest configuration before writing tests. The `test` script must be exactly `vitest run`.

- [ ] **Step 2: Write the failing backup test**

  Add a real fake IndexedDB fixture containing at least one record in every table, including image data URLs stored in IndexedDB photo fields, `ajustes`, and `sesionActiva`. Assert export, clear, import, and deep equality of every table. Add separate tests for corrupt JSON, a greater `schemaVersion`, and a forced mid-import failure, asserting existing data remains unchanged.

- [ ] **Step 2: Run the backup test and verify the expected missing-module failure**

  Run `npm test -- src/core/backup.test.ts`; expected failure is the unimplemented backup/database modules, not a test syntax error.

- [ ] **Step 3: Run the backup test and verify the expected missing-module failure**

  Run `npm test -- src/core/backup.test.ts`; expected failure is the unimplemented backup/database modules, not a test syntax error.

- [ ] **Step 4: Add the minimal Vite and Vitest scaffold**

  Configure only the approved runtime and development dependencies, TypeScript, ESLint, Vitest with `fake-indexeddb` and `jsdom`, and Vite `base: '/suite_personal/'`.

- [ ] **Step 5: Run the test again**

  Confirm it still fails for the missing database/backup implementation.

### Task 2: Dexie Schema and Safe Backup Service

**Files:**
- Create: `src/core/db.ts`.
- Create: `src/core/backup.ts`.
- Modify: `src/core/backup.test.ts` only as needed to use the final public interfaces.

**Interfaces:**
- `db`: exported Dexie database named `suite`, version 1, with `ajustes`, `personas`, `prendas`, `outfits`, `proyectos`, `sesiones`, `sesionActiva`, `prestamos`, `amigos`, `contactos`, and `mezclas`.
- `exportBackup(): Promise<BackupPayload>` and `exportBackupFile(): Promise<Blob>`.
- `parseBackup(input: string | Blob): Promise<ValidatedBackup>`.
- `replaceFromBackup(backup: ValidatedBackup): Promise<BackupCounts>`.
- `getBackupCounts(backup: ValidatedBackup): BackupCounts`.

- [ ] **Step 1: Implement the schema and version-1 migration**

  Define typed records with `id`, `creadoEn`, and `actualizadoEn` where applicable, the singleton/session tables, and `version(1).stores(...)` without `upgrade()` because Dexie does not run an upgrade callback on first creation. Add a comment describing where version 2 migrations will be added. Store photo data URLs directly in the typed records.

- [ ] **Step 2: Implement complete backup serialization**

  Serialize all tables, schema version, export timestamp, and photo data URLs without network access. Produce the required `suite-respaldo-AAAA-MM-DD.json` filename through the file helper.

- [ ] **Step 3: Implement parse-first validation**

  Parse the full input, validate schema version and every table's array/object shape before opening a write transaction. Reject future versions with a clear Spanish error.

- [ ] **Step 4: Implement atomic replacement**

  Replace all tables in one Dexie transaction only after validation. Ensure a forced failure rolls the transaction back completely. Return per-table counts for the confirmation dialog.

- [ ] **Step 5: Run the focused and full test suites**

  Run `npm test -- src/core/backup.test.ts` and then `npm test`; expected result is all backup round-trip, corruption, version, photo, and atomic replacement tests passing.

### Task 3: Design Tokens, Themes, Shell, and Empty Apps

**Files:**
- Create: `src/core/theme/tokens.css`, `src/core/theme/themes.ts`, `src/core/theme/ThemeProvider.tsx`.
- Create: `src/core/ui/Button.tsx`, `src/core/ui/Card.tsx`.
- Create: `src/shell/AppShell.tsx`, `src/shell/Home.tsx`, `src/shell/Settings.tsx`, `src/shell/shell.module.css`.
- Create: `src/core/ui/Dialog.tsx`.
- Create: `src/apps/armario/Empty.tsx`, `src/apps/enfoque/Empty.tsx`, `src/apps/prestamos/Empty.tsx`, `src/apps/radar/Empty.tsx`, `src/apps/ambiente/Empty.tsx`.
- Modify: `src/main.tsx`.

**Interfaces:**
- `ThemeProvider` persists manual selection through the `ajustes` table and chooses Claro/Oscuro from `prefers-color-scheme` when no manual choice exists.
- `AppShell` exposes HashRouter routes for home, settings, and each empty app screen.

- [ ] **Step 1: Add token and theme behavior**

  Define all required CSS variables, four themes, reduced-motion handling, readable contrast pairs, and the theme selector without hard-coded component colors/fonts/shadows.

- [ ] **Step 2: Add routing and empty screens**

  Add the home cards, one empty screen per app, settings backup controls, a confirmation dialog that lists records per table before import, and a bottom navigation containing five apps plus settings. Use CSS Modules for shell styles; only tokens and base styles are global.

- [ ] **Step 3: Add backup warning and startup persistence request**

  On startup call `navigator.storage.persist()` when available. Show a discreet export reminder when `ajustes` indicates the last backup is older than 14 days or absent. Export updates the last-backup date in `ajustes`; import restores it and applies the restored theme without reload.

- [ ] **Step 4: Run the app and verify the shell manually**

  Run `npm run dev -- --host`; verify hash navigation, 360px layout, 44px controls, theme changes without reload, reduced motion CSS, and all six bottom-nav destinations.

### Task 4: PWA and GitHub Pages Workflow

**Files:**
- Modify: `vite.config.ts`.
- Create: `public/favicon.svg`, `public/pwa-192.png`, `public/pwa-512.png`.
- Create: `.github/workflows/deploy.yml`.

**Interfaces:**
- Vite build emits a PWA manifest with `scope: '/suite_personal/'` and `start_url: '/suite_personal/'`, plus a service worker precaching the static app.

- [ ] **Step 1: Configure `vite-plugin-pwa`**

  Use the approved plugin with static manifest metadata, locally bundled assets, and no runtime network dependency.

- [ ] **Step 2: Add the Pages workflow**

  On pushes to `main`, install dependencies, run lint/tests/build, upload the Vite `dist` artifact, and deploy using GitHub Pages actions with least required permissions.

- [ ] **Step 3: Build and inspect generated PWA metadata**

  Run `npm run build`; verify `dist/manifest.webmanifest`, service-worker output, `/suite_personal/` URLs, and no external asset URLs.

### Task 5: Final Verification and Captures

**Files:**
- No product files unless verification reveals a defect.
- Create: `artifacts/` screenshots only if the repository convention permits generated review artifacts.

- [ ] **Step 1: Run the required checks**

  Run `npm test`, `npm run lint`, and `npm run build`; record exact failures rather than masking them.

- [ ] **Step 2: Capture two theme states**

  Use the local browser to capture the home screen in Claro and Papel or Retro, showing the shell and bottom navigation. Keep captures outside the repository and do not commit them.

- [ ] **Step 3: Review the diff and Listo cuando**

  Run the built app with `vite preview` and verify offline reopening after first load, inspect contrast for all four themes at 4.5:1 or better, and run Lighthouse accessibility on home targeting 90 or higher. If a check cannot be run in the environment, report that explicitly. Confirm no app logic was added, no `.env` was opened, no unapproved dependency was introduced, and report each base readiness point with its verification method.
