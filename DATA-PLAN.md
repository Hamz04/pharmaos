# Data Plan

## Context provenance
- `can u make a website fully well done pharmaos it's Quebec Montreal pharmacist assistant training app . So count pills etc . Tutorials , quizzes` (prior user statement; defines the product: a training app for pharmacy assistants — assistants techniques en pharmacie (ATP) — in Québec/Montréal, with pill counting, tutorials, and quizzes)
- `My brother is pharmacist he knows pharmacist owners I want sell software` (prior user statement; the buyer is the pharmacy owner, so the app needs an owner-facing side, not just trainee screens)
- `Well yeah owner but app meant for assistant like when I worked at La source we had a training app for sales ppl and the grant of store would` (prior user statement; confirms the model: owner buys/manages, assistants train inside it — like a retail chain's staff training app)
- `Add a login system with two roles: pharmacy assistant and pharmacist owner. Assistants log in to do the training (pill counting, tutorials, quizzes) and see their own progress. Owners log in to a dashboard where they can see their team's progress — who's finished which tutorials, quiz scores, pill-counting accuracy — and manage/add their assistants. Keep it simple: email + password, pick your role at signup.` (follow-up handoff; defines the auth + role split and the owner dashboard contents)

## Tested sources
### Québec ATP role grounding (web search)
**Used by**: curriculum design only (module topics, task vocabulary, French terminology) — no runtime fetching
**Test command**: `browser.search` query `assistant technique en pharmacie Québec tâches formation ATP comptage pilules` (fr)
**Sample output**: Gouvernement du Québec job page for Pharmacy Technical Assistants (DVS/DEP code 5394, placement 80.5%); OPQ-linked task tables: ATP informatise les ordonnances, prépare les médicaments, reçoit/traite les commandes, décompte, conditionnement, inventaire, registres, substances contrôlées, confidentialité; pharmacist remains responsible for all pharmacy activities with double-vérification steps.
**Processing**: Topics distilled into 6 training modules (accueil & saisie d'ordonnances, décompte & conditionnement, inventaire & réception, substances contrôlées & registres, confidentialité & sécurité, service à la clientèle & RAMQ basics). All lesson/quiz content is authored in-repo as the product's own curriculum; no external facts (prices, salaries, statistics) are presented as data in the app.

### Insulin glargine storage correction (web search, round 2)
**Used by**: Inventaire lesson text + timed-quiz explanation (server/src/quizData.ts)
**Test command**: `browser.search` query `insulin glargine Lantus product monograph in-use 28 days below 30°C do not freeze storage`
**Sample output**: Lantus (insulin glargine) FDA label via DailyMed — unopened: refrigerate 2 °C–8 °C, discard after expiry; in-use vial: discard 28 days after opening, may be kept unrefrigerated up to 28 days below 30 °C (86 °F) away from heat/light; SoloStar in-use: room temperature only, discard after 28 days; never freeze — discard if frozen.
**Processing**: Corrected the overstated "hours at room temperature may have to be discarded" wording in the lesson and the quiz explanation to the monograph rule (in-use stable ≤28 days <30 °C; discard decisions per monograph / pharmacist; never freeze). Source URLs (verbatim): http://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=b861fdd9-e134-436e-8c0c-a60dd0006dd3&type=display and https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/021081s072lbl.pdf?ref=i4ht29

### Round 2 additions (user handoffs)
- Completion integrity: per-lesson dwell/scroll/check gates; `lesson_progress` rows + `module_progress.seconds_spent`; answer keys/explanations moved server-only (`server/src/quizData.ts`, `server/src/lessonData.ts`); shuffled quiz attempts stored in `quiz_attempt_tokens`.
- Six knowledge areas (Médicaments, Comptage, Calculs, Ordonnances, Inventaire, Procédures) structure modules (`area` field) and 8 training capsules (`client/src/capsuleData.ts`).
- AI helper (`askHelper` action): educational-only, deterministic dispensing-pattern screen + `ctx.inference` classification; dispensing questions get the app's fixed refusal.
- Engineering log: single source `client/src/engLogText.ts` rendered as a page and downloadable .txt.

### Round 3 additions (user handoff)
- Starter videos: `listVideos` seeds 3 sample rows per pharmacy on first read when the library is empty (flagged `is_sample`, deletable by the owner like any video). URLs verified via `browser.search` / `browser.open` on 2026-12-02, copied verbatim:
  - Pill-counting demo (module decomptage): https://www.youtube.com/shorts/zxQYCgShSQY — "A day in the life of a pharmacist: counting pills and filling prescriptions" (YouTube).
  - Sterile compounding / virtual cleanroom (module preparations): https://www.youtube.com/embed/mDdFCypP8Ok?rel=0 — Penguin Innovations / Purdue virtual cleanroom (USP <797>) training video, embed URL taken from the Purdue newsroom page opened in the browser.
  - Situational scenario — pharmacist–patient consultation role-play (module service): https://www.youtube.com/watch?v=7Zlgl6fyUFY — "Pharmacy OSCE | Pharmacist–Patient Consultation Role-Play" (YouTube).
- Owner audit trail: `getTeamDashboard` now also returns full per-assistant quiz-attempt and pill-session histories (with attempt numbers); `exportTeamRecord` returns the whole team's record (completions, attempts, pill sessions, review sessions) for the CSV download and the print/PDF view.
- Content: two advanced modules added client-side (`preparations` — magistral & sterile preparation; `ramq` — RAMQ billing & claims) with server-only keys in `server/src/quizData.ts` / `server/src/lessonData.ts`; the `substances` module gains a 5th lesson + quiz question on narcotic destruction and returns. Spaced repetition: `review_logs` rows written by `logReview`; the assistant home computes due/upcoming reviews from module completion dates (schedule J+1, J+3, J+7, J+14, J+30, then every 30 days).
- Auth: minimum password raised to 8 characters (signup + owner-added assistants + reset). Email verification: signup stores `email_verified = 0` and issues a 6-digit code (`auth_codes`, purpose `verify`, 24 h); no mail channel exists in-artifact, so the code is delivered in-app (shown once after signup and via resend) and confirmed through `verifyEmail`. Password reset follows the same in-app code flow (`requestPasswordReset` / `resetPassword`, 30-minute code, all sessions revoked on reset). Pre-existing accounts keep `email_verified = 1` via the migration default, so nobody is locked out. PBKDF2 hashing and role checks unchanged.

### Round 4 additions (user handoff)
- Pill-counting trainer rebuilt as a hands-on 3D simulation (`client/src/Trainer3D.tsx`, three.js via npm `three` + `@types/three`): 3D counting tray and tablets, spatula sweep with tray-plane physics, capture into groups of 5 in a gridded counting zone, drag-back to uncount, animated pour into an amber vial with a rising fill level. Training structure unchanged: prescription, timer, 3 difficulty levels with the same overpour ranges, streaks, and `logPillSession` server logging on pour completion. No schema or action changes.
- Post-login visual polish: sticky header+nav with soft shadow, elevated cards across home/dashboard/videos/capsules, assistant home hero panel with progress percentage. No data changes.

### Round 5 additions (user handoff — polish round)
- Module covers: every one of the 8 modules now has its own generated flat-illustration cover in `client/src/assets/` (same lime/amber style family as the original three): `cover-safe.webp` (substances — technician placing bottles in a steel safe, register book), `cover-shield.webp` (confidentialite — private consultation + shield/lock motif), `cover-service.webp` (service — pill-organizer explanation at the counter), `cover-preparations.webp` (preparations — garbed technician at a laminar-flow hood), `cover-ramq.webp` (ramq — billing desk with green health card, receipt printer, calculator). New `CoverId` values `service` / `preparations` / `ramq`; the drawn `CoverMotif` fallback remains only as a safety net. Capsule thumbnails resolve through the same map, so they inherit the real covers too.
- Hero: `hero-counter.webp` regenerated with the green cross fully inside the frame (clear space above it) and all figures fully in-frame; the auth banner crops with `object-[50%_22%]` so the cross stays visible in the wide strip.
- Fonts self-hosted: Public Sans variable woff2 (latin + latin-ext, normal wght 100–900 + italic 400) downloaded from Google Fonts (fonts.gstatic.com/s/publicsans/v21) into `client/src/assets/fonts/` with `@font-face` + unicode-range declarations in `theme.css`; the Google Fonts `@import` is gone, so no external fetch at runtime.
- Header: identity restructured to wordmark / name + role badge pill / pharmacy name · city sub-line (always visible, no `sm:` hiding), fixing narrow-phone truncation.

## Long-term data behavior- **Refresh policy**: None — no external data at runtime; all state is user-generated through actions. No cron.
- **Growth**: One row per account, per module-completion, per quiz attempt, per pill-count session. Bounded by team size; owner dashboard aggregates on read.
- **Ordering**: Owner team list sorted by name; activity newest first; modules in fixed curriculum order.
- **Time semantics**: Timestamps stored as creation instants (timestamp_ms), rendered viewer-local.

## Rejected approaches
- **Tried**: Single shared demo account / no auth
  **Why rejected**: The handoff explicitly requires two roles with separate views; owner must see only their own team.
- **Tried**: Owner invites assistants by email link
  **Why rejected**: No mail channel in-artifact; instead assistants pick their pharmacy at signup from the list of registered pharmacies (simple, works immediately), and owners can also add assistant accounts directly from the dashboard.
- **Imagery**: Not needed — the pill-counting trainer renders pills as drawn UI elements (counting tray simulation), and the design is a functional training tool with no photographic subjects.
