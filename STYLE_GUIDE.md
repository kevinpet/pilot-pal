# Pilot Pal Style Guide

## Design Direction
Professional, aviation-adjacent, and lightly technical.

- Base tone: clean light surfaces, cool grays, strong avionics blue.
- Accent tone: carbon-style dark controls for high-priority navigation and context controls.
- Visual density: compact and readable for operational data entry.

## Color Tokens
Use only CSS variables from `:root` in `styles.css`.

- `--bg`: `#EEF2F6` (app background)
- `--surface`: `#FFFFFF` (cards/panels/inputs)
- `--surface-alt`: `#F6F9FC` (secondary panel background)
- `--line`: `#CFD8E3` (borders/dividers)
- `--text`: `#17212B` (primary text)
- `--muted`: `#5A6B7D` (secondary text)
- `--accent`: `#0B5CAD` (primary actions/highlights)
- `--accent-strong`: `#083E73` (secondary actions/headings)
- `--success`: `#0E8A6A` (positive status)
- `--warning`: `#D48A00` (warning status)
- `--danger`: `#B3261E` (destructive actions/errors)
- `--carbon`: `#2A313A` (top nav / technical controls)

## Component Rules
- Top bar: use `--carbon` for high-importance control (`Aircraft` menu trigger).
- Panels: default to `--surface`, use `--surface-alt` sparingly for setup/config panels.
- Borders/dividers: always `--line`.
- Primary buttons: `--accent`.
- Secondary buttons: `--accent-strong`.
- Destructive buttons/text: `--danger`.
- Field labels/help text: `--muted`.

## Typography
- Font stack: `"Avenir Next", "Segoe UI", sans-serif`.
- Keep headings concise and operational (no marketing copy).
- Prefer short labels with aviation abbreviations where standard (Hobbs, Tach, VOR, ELT).

## Spacing and Shape
- Corner treatment: default to square edges for panels, controls, menus, tables, and modals.
- Exception: circular affordances are allowed where the shape communicates meaning clearly (for example the small remove `x` badge on staged import files).
- Use compact spacing for dense operational entry (`0.5-0.75rem` control padding/gaps).

## Interaction
- Menu and critical context controls should visibly indicate active selection.
- Destructive actions must require explicit confirmation.
- Empty states should instruct the next action directly.

## Extension Guidelines
- Add new colors as tokens first, then use them.
- Avoid hard-coded hex values in component rules unless documenting a one-off exception.
- Keep the UI light-first; dark elements should be reserved for key controls and hierarchy.
