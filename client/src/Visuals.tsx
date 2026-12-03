// Visual renderers for scenario quizzes and lesson diagrams.
// All visuals are data-driven from content.ts VisualSpec / DiagramId so the
// curriculum stays declarative and the grading indices line up with the
// option order.

import type { DiagramId, Lang, VisualSpec } from "./content";
import { STRINGS } from "./strings";

function Pill({ small = false }: { small?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-block rounded-full border border-[var(--border)] bg-white shadow-sm ${
        small ? "h-3.5 w-5" : "h-4 w-6"
      }`}
    />
  );
}

/** Counting tray with N pills, grouped visually in fives. */
export function TrayVisual({ pills }: { pills: number }) {
  const groups: number[] = [];
  let remaining = pills;
  while (remaining > 0) {
    const g = Math.min(5, remaining);
    groups.push(g);
    remaining -= g;
  }
  return (
    <div className="rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-alt)] p-4">
      <div className="flex flex-wrap gap-x-4 gap-y-3">
        {groups.map((g, gi) => (
          <div key={gi} className="flex gap-1" aria-hidden>
            {Array.from({ length: g }).map((_, i) => (
              <Pill key={i} small />
            ))}
          </div>
        ))}
      </div>
      <p className="sr-only">{pills}</p>
    </div>
  );
}

interface PickProps {
  picked: number | null;
  answer: number;
  onPick?: (index: number) => void;
}

function rowState(
  index: number,
  picked: number | null,
  answer: number,
): "idle" | "correct" | "wrong" | "dim" {
  if (picked === null) return "idle";
  if (index === answer) return "correct";
  if (index === picked) return "wrong";
  return "dim";
}

const rowClasses: Record<string, string> = {
  idle: "border-[var(--border)] bg-[var(--surface)]",
  correct: "border-[var(--accent)] bg-[var(--accent-soft)]",
  wrong: "border-[var(--danger)] bg-[var(--danger-soft)]",
  dim: "border-[var(--border)] bg-[var(--surface)] opacity-60",
};

/** A document card (label, invoice, bag tag) whose rows can be tapped. */
export function CardVisual({
  spec,
  lang,
  picked,
  answer,
  onPick,
}: {
  spec: Extract<VisualSpec, { type: "card" }>;
  lang: Lang;
} & PickProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <p className="border-b border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
        {spec.heading[lang]}
      </p>
      <div>
        {spec.rows.map((row, i) => {
          const state = rowState(i, picked, answer);
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== null || !onPick}
              onClick={() => onPick?.(i)}
              aria-pressed={picked === i}
              className={`flex w-full items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 text-left last:border-b-0 ${rowClasses[state]}`}
            >
              <span className="text-sm text-[var(--dim)]">{row.label[lang]}</span>
              <span className="text-right text-[15px] font-bold text-[var(--text)]">
                {row.value}
                {picked !== null && i === answer ? " ✓" : ""}
                {picked !== null && i === picked && i !== answer ? " ✗" : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Narcotics register table whose lines can be tapped. */
export function RegisterVisual({
  spec,
  lang,
  picked,
  answer,
  onPick,
}: {
  spec: Extract<VisualSpec, { type: "register" }>;
  lang: Lang;
} & PickProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <p className="border-b border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
        {spec.heading[lang]}
      </p>
      <div>
        {spec.rows.map((row, i) => {
          const state = rowState(i, picked, answer);
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== null || !onPick}
              onClick={() => onPick?.(i)}
              aria-pressed={picked === i}
              className={`flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-left last:border-b-0 ${rowClasses[state]}`}
            >
              <span className="shrink-0 rounded-md bg-[var(--surface-alt)] px-2 py-1 text-xs font-bold tabular-nums text-[var(--text)]">
                {row.time}
              </span>
              <span className="flex-1 text-sm text-[var(--text)]">{row.text[lang]}</span>
              <span className="shrink-0 text-[15px] font-extrabold tabular-nums text-[var(--text)]">
                {row.balance}
                {picked !== null && i === answer ? " ✓" : ""}
                {picked !== null && i === picked && i !== answer ? " ✗" : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** One row of a weekly pill organizer; cells can be tapped. */
export function PilulierVisual({
  spec,
  lang,
  picked,
  answer,
  onPick,
}: {
  spec: Extract<VisualSpec, { type: "pilulier" }>;
  lang: Lang;
} & PickProps) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
        {spec.heading[lang]}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {spec.cells.map((cell, i) => {
          const state = rowState(i, picked, answer);
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== null || !onPick}
              onClick={() => onPick?.(i)}
              aria-pressed={picked === i}
              className={`rounded-2xl border-2 px-3 py-3 text-left ${rowClasses[state]}`}
            >
              <span className="text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
                {cell.moment[lang]}
                {picked !== null && i === answer ? " ✓" : ""}
                {picked !== null && i === picked && i !== answer ? " ✗" : ""}
              </span>
              <span className="mt-1.5 flex min-h-6 flex-wrap gap-1">
                {cell.items.length === 0 ? (
                  <span className="text-xs text-[var(--dim)]">—</span>
                ) : (
                  cell.items.map((_item, j) => (
                    <span key={j} className="flex items-center gap-1">
                      <Pill small />
                    </span>
                  ))
                )}
              </span>
              {cell.items.map((item, j) => (
                <span key={j} className="mt-0.5 block text-[11px] leading-tight text-[var(--text)]">
                  {item}
                </span>
              ))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A patient-at-the-counter scene: speech bubble + context line. */
export function SceneVisual({
  spec,
  lang,
}: {
  spec: Extract<VisualSpec, { type: "scene" }>;
  lang: Lang;
}) {
  const t = STRINGS[lang];
  return (
    <figure className="rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
      <blockquote className="relative rounded-2xl bg-[var(--surface)] px-4 py-3 text-[15px] font-medium leading-relaxed text-[var(--text)] shadow-sm">
        {spec.patient[lang]}
      </blockquote>
      <figcaption className="mt-2 text-xs text-[var(--dim)]">
        {t.patientSays} · {spec.context[lang]}
      </figcaption>
    </figure>
  );
}

export function QuestionVisual({
  visual,
  lang,
  picked,
  answer,
  onPick,
}: {
  visual: VisualSpec;
  lang: Lang;
} & PickProps) {
  switch (visual.type) {
    case "card":
      return <CardVisual spec={visual} lang={lang} picked={picked} answer={answer} onPick={onPick} />;
    case "register":
      return <RegisterVisual spec={visual} lang={lang} picked={picked} answer={answer} onPick={onPick} />;
    case "pilulier":
      return <PilulierVisual spec={visual} lang={lang} picked={picked} answer={answer} onPick={onPick} />;
    case "tray":
      return <TrayVisual pills={visual.pills} />;
    case "scene":
      return <SceneVisual spec={visual} lang={lang} />;
  }
}

// ---------------------------------------------------------------------------
// Lesson diagrams (crisp vector diagrams, no baked-in image text)
// ---------------------------------------------------------------------------

export function LessonDiagram({ id, lang }: { id: DiagramId; lang: Lang }) {
  const t = STRINGS[lang];
  if (id === "counting") {
    return (
      <figure className="rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3" aria-hidden>
          {[5, 10, 15, 20, 25, 30].map((n) => (
            <div key={n} className="text-center">
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Pill key={i} small />
                ))}
              </div>
              <p className="mt-1 text-sm font-extrabold tabular-nums text-[var(--accent-strong)]">{n}</p>
            </div>
          ))}
        </div>
        <figcaption className="mt-3 text-xs text-[var(--dim)]">{t.diagramCounting}</figcaption>
      </figure>
    );
  }
  if (id === "fefo") {
    const boxes = [
      { date: "2027-03", front: true },
      { date: "2027-08", front: false },
      { date: "2028-01", front: false },
    ];
    return (
      <figure className="rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
        <div className="flex items-end gap-2" aria-hidden>
          <span className="pb-1 text-lg text-[var(--accent-strong)]">→</span>
          {boxes.map((b) => (
            <div
              key={b.date}
              className={`flex h-16 flex-1 flex-col items-center justify-center rounded-lg border-2 ${
                b.front
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <span className="text-xs font-bold tabular-nums text-[var(--text)]">{b.date}</span>
              {b.front && (
                <span className="mt-0.5 text-[10px] font-bold uppercase text-[var(--accent-strong)]">
                  {t.diagramFefoFirst}
                </span>
              )}
            </div>
          ))}
        </div>
        <figcaption className="mt-3 text-xs text-[var(--dim)]">{t.diagramFefo}</figcaption>
      </figure>
    );
  }
  // fridge
  return (
    <figure className="rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
      <div className="flex items-center gap-4" aria-hidden>
        <div className="relative h-28 w-16 shrink-0 rounded-lg border-2 border-[var(--border)] bg-[var(--surface)]">
          <div className="absolute inset-x-1 top-1 bottom-1 rounded bg-[var(--accent-soft)]" />
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--accent)]" />
          <span className="absolute inset-x-0 top-2 text-center text-[10px] font-bold text-[var(--accent-strong)]">8 °C</span>
          <span className="absolute inset-x-0 bottom-2 text-center text-[10px] font-bold text-[var(--accent-strong)]">2 °C</span>
        </div>
        <div className="space-y-1.5 text-xs text-[var(--text)]">
          <p><span className="font-bold text-[var(--accent-strong)]">2 °C – 8 °C</span> · {t.diagramFridgeZone}</p>
          <p><span className="font-bold text-[var(--danger)]">&lt; 0 °C</span> · {t.diagramFridgeFreeze}</p>
          <p><span className="font-bold text-[var(--warn)]">&gt; 8 °C</span> · {t.diagramFridgeWarm}</p>
        </div>
      </div>
      <figcaption className="mt-3 text-xs text-[var(--dim)]">{t.diagramFridge}</figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Module cover motifs for the two modules without a photo illustration
// (controlled substances / confidentiality): drawn brand motifs.
// ---------------------------------------------------------------------------

export function CoverMotif({ kind }: { kind: "safe" | "shield" }) {
  if (kind === "safe") {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--surface-alt)]" aria-hidden>
        <svg viewBox="0 0 120 90" className="h-20 w-28">
          <rect x="25" y="15" width="70" height="60" rx="6" fill="none" stroke="var(--accent)" strokeWidth="4" />
          <circle cx="60" cy="45" r="14" fill="none" stroke="var(--accent)" strokeWidth="4" />
          <circle cx="60" cy="45" r="4" fill="var(--accent-bright)" />
          <path d="M60 31v-6M60 65v-6M46 45h-6M80 45h-6" stroke="var(--accent)" strokeWidth="4" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--surface-alt)]" aria-hidden>
      <svg viewBox="0 0 120 90" className="h-20 w-28">
        <path
          d="M60 10 L95 22 V45 C95 65 78 76 60 82 C42 76 25 65 25 45 V22 Z"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="4"
        />
        <rect x="48" y="40" width="24" height="18" rx="3" fill="var(--accent-bright)" />
        <path d="M53 40 v-6 a7 7 0 0 1 14 0 v6" fill="none" stroke="var(--accent)" strokeWidth="4" />
      </svg>
    </div>
  );
}
