# PharmaOS

PharmaOS is a training platform for pharmacy technical assistants (ATP) in Québec, sold to pharmacist owners. Assistants train (pill counting, tutorials, scenario quizzes, training capsules, video library); owners watch their team's progress from a dashboard.

- **Stack:** React 19 + TypeScript client, Bun server actions, Drizzle ORM + SQL migrations, Tailwind CSS, Three.js for the 3D pill-counting trainer.
- **Language:** French-first with an English toggle.
- **Theme:** lime green on white.

## Features

- **3D pill-counting trainer** — a hands-on simulation at the pharmacy counter: drag the spatula to sweep tablets into groups of 5 on a steel tray, pour into a labeled amber vial. Prescription, timer, 3 difficulty levels, streaks, server-logged sessions.
- **8 tutorial modules, 49 scenario quizzes** — organized around six knowledge areas (Médicaments, Comptage, Calculs, Ordonnances, Inventaire, Procédures), including advanced modules for magistral/sterile preparation and RAMQ billing. Lessons are gated (reading time + scroll + per-lesson check) before a module counts as complete.
- **Quizzes** — shuffled every attempt, graded server-side, 80% pass mark, 20-second timed counter decisions.
- **Capsules de formation** — short 5–8 minute training capsules with difficulty levels.
- **AI helper** — answers educational questions only. It never makes real dispensing decisions; anything about a real patient's instructions is refused and redirected to the pharmacist and the verified prescription.
- **Video library** — per-pharmacy training videos (YouTube/Vimeo/file), tagged by module.
- **Owner dashboard** — per-assistant module completions, quiz attempt history, pill-counting accuracy, time-on-module, CSV/PDF export.
- **Auth** — two roles (assistant / pharmacist owner), PBKDF2 password hashing, email verification and password reset.
- **Engineering log** — full lifecycle documentation in `docs/ENGINEERING-LOG.txt`.

## Project layout

- `client/` — React app (`src/`: screens, `Trainer3D.tsx`, `content.ts`, `capsuleData.ts`, quiz/lesson checks)
- `server/src/` — server actions (`actions.ts`), Drizzle schema (`schema.ts`), lesson/quiz data
- `drizzle/` — SQL migrations
- `docs/ENGINEERING-LOG.txt` — requirements → architecture → implementation → testing → deployment → maintenance, plus a feature-by-feature reference
- `DATA-PLAN.md` — data model notes

## Running it

```bash
bun install
bun run typecheck
bun run build
```

This codebase was built to run on the Muse artifact runtime, which provides the `@hatch/space-sdk` package and the app database. Running it standalone needs a compatible host for the server actions and the Drizzle/SQLite database (see `server/src/schema.ts` and `drizzle/`).

## Note on media assets

The binary media assets (module-cover and hero `.webp` images, `Public Sans` `.woff2` fonts under `client/src/assets/`, and the app icon) are stored in this repo as base64-encoded `.b64` files, because the GitHub connector used for the initial push only handles UTF-8 text. After cloning, restore them with:

```bash
python3 scripts/restore-assets.py
```

That decodes every `.b64` file in place. The decoded binaries are git-ignored; the `.b64` files are the tracked source. If you add the real binary files to the repo directly later, delete the matching `.b64` file. The live application database (`app.db`) is intentionally excluded — it holds real user accounts and training records.
