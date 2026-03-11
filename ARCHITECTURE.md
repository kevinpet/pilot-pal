# Pilot Pal Architecture And Goals

## Product Goals

Pilot Pal is a GA maintenance and operations tracker centered on the aircraft as the core unit.

Current goals:
- Capture flight activity with enough detail to trend utilization and consumables.
- Keep context scoped to one selected aircraft at a time for clarity.
- Support practical data portability and import from common pilot tooling (ForeFlight CSV, Pilot Pal JSON).

Near-term goals:
- Expand compliance tracking from VOR-only into a broader inspections model.
- Prepare a maintenance category for imported and manually-entered logbook work.

## Scope And Domain Model

Current primary entities:
- `Aircraft`: registration, manufacturer, model, profile dates (annual, ELT, transponder, pitot/static).
- `Flight`: date, route, hobbs/tach start/end + durations, total time, fuel/oil added, notes.
- `VOR Check`: date, method/reference, OBS/indication/error, notes.

Planned domain evolution (documented, not implemented yet):
- Replace the conceptual “VOR checks section” with a broader `Inspections` category.
- Model VOR checks as one inspection type within `Inspections`.
- Add a third category: `Maintenance`, for service/repair/modification events and logbook-derived entries.

Target top-level grouping under each aircraft:
1. Flights
2. Inspections (includes VOR checks)
3. Maintenance (future)

## Frontend Architecture

Single-page app with module scripts:
- [`index.html`](/Users/kevin/Documents/Playground/index.html): layout, panels, forms, modal shell.
- [`styles.css`](/Users/kevin/Documents/Playground/styles.css): visual system and component styling.
- [`js/main.mjs`](/Users/kevin/Documents/Playground/js/main.mjs): app state, rendering, event wiring, import/export, UI orchestration.
- [`js/storage.mjs`](/Users/kevin/Documents/Playground/js/storage.mjs): persistence adapters and normalization boundary for local storage.
- [`js/aircraftMenu.mjs`](/Users/kevin/Documents/Playground/js/aircraftMenu.mjs): aircraft selector menu behavior.
- [`js/utils.mjs`](/Users/kevin/Documents/Playground/js/utils.mjs): formatting, parsing, and reusable helpers.

UI model:
- Aircraft is a persistent context selected from the top bar.
- All displayed data and entry forms are scoped to current aircraft.
- Import workflow is modal-based with staging, raw preview, and policy controls.

## Data And Persistence

Storage backend:
- Browser `localStorage` via `storage.mjs`.

Persistence characteristics:
- Entire app state is client-side and per-origin.
- Data is persisted across reloads within same browser/origin.
- Import applies normalized entries into local state; no server-side persistence exists.

Important constraint:
- Current local model is intentionally simple and synchronous. If maintenance depth grows, a future migration path to IndexedDB or a backend API should be considered.

## Import Pipeline

Supported inputs:
- ForeFlight Logbook CSV
- Pilot Pal JSON

Current pipeline shape:
1. Stage one or more files.
2. Show raw preview content (CSV shown as raw comma-split rows).
3. Configure duplicate and new-aircraft handling policy.
4. Parse and apply during import action.

Design intent:
- Preview should show source rows clearly before semantic import decisions.
- Validation and merge decisions happen at apply-time, not at preview-time.

## Testing Strategy

Primary automated coverage is end-to-end Playwright tests in:
- [`tests/e2e/app.spec.js`](/Users/kevin/Documents/Playground/tests/e2e/app.spec.js)

Covered flows include:
- Empty-state onboarding and aircraft selection.
- Flight/VOR create-edit-delete flows.
- Aircraft scoping and deletion behavior.
- Import flows (CSV/JSON), policy behavior, multi-file staging, and persistence.

## Planned Refactor Direction (No Code Changes Yet)

To support broader maintenance tracking cleanly:
- Introduce a generic `Inspection` record type with a `type` field (e.g., `vor`, `annual`, `transponder`, etc.).
- Move VOR-specific fields into optional subtype payload for `type=vor`.
- Introduce `MaintenanceEntry` type for logbook events (date, aircraft, category, description, references, intervals where applicable).
- Keep aircraft-scoped read models for summaries so dashboard values derive from canonical entries.

Migration principle:
- Preserve current user data by mapping existing VOR records into `Inspection(type=vor)` during migration.
