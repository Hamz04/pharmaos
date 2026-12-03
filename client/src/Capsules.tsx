// "Capsules de formation" explorer: a visual grid of short capsules
// (5–8 min) filterable by knowledge area, plus a focused reader view.

import { useState } from "react";
import { KNOWLEDGE_AREAS, type KnowledgeArea, type Lang } from "./content";
import { CAPSULES, type Capsule, type CapsuleLevel } from "./capsuleData";
import { STRINGS } from "./strings";
import { imageForCover } from "./Assistant";
import { CoverMotif } from "./Visuals";

function levelLabel(level: CapsuleLevel, t: (typeof STRINGS)["fr"]): string {
  switch (level) {
    case "debutant":
      return t.levelDebutant;
    case "intermediaire":
      return t.levelIntermediaire;
    default:
      return t.levelAvance;
  }
}

function areaTitle(area: KnowledgeArea, lang: Lang): string {
  return KNOWLEDGE_AREAS.find((a) => a.id === area)?.title[lang] ?? area;
}

function CapsuleThumb({ capsule }: { capsule: Capsule }) {
  const img = imageForCover(capsule.cover);
  if (img) {
    return <img src={img} alt="" className="h-28 w-full rounded-t-2xl object-cover object-center" loading="lazy" />;
  }
  return (
    <div className="h-28 w-full overflow-hidden rounded-t-2xl" aria-hidden>
      <CoverMotif kind={capsule.cover === "safe" ? "safe" : "shield"} />
    </div>
  );
}

export function CapsuleExplorer({ lang }: { lang: Lang }) {
  const t = STRINGS[lang];
  const [area, setArea] = useState<KnowledgeArea | "all">("all");
  const [open, setOpen] = useState<Capsule | null>(null);

  if (open) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen(null)}
          className="text-sm font-semibold text-[var(--accent-strong)]"
        >
          ← {t.back}
        </button>
        <div className="mt-3 overflow-hidden rounded-2xl border border-[var(--border)]">
          <CapsuleThumb capsule={open} />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
          {areaTitle(open.area, lang)} · {open.minutes} {t.min} · {levelLabel(open.level, t)}
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text)]">
          {open.title[lang]}
        </h2>
        <p className="mt-1 text-sm text-[var(--dim)]">{open.summary[lang]}</p>
        <article className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
          {open.body[lang].map((para, i) => (
            <p key={i} className="mt-2 text-[15px] leading-relaxed text-[var(--text)] first:mt-0">
              {para}
            </p>
          ))}
        </article>
        <section className="mt-4 rounded-2xl bg-[var(--surface-alt)] p-5" aria-label={t.keyPoints}>
          <h3 className="font-bold text-[var(--text)]">{t.keyPoints}</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-[var(--text)]">
            {open.keyPoints.map((kp, i) => (
              <li key={i}>{kp[lang]}</li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  const shown = area === "all" ? CAPSULES : CAPSULES.filter((c) => c.area === area);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">{t.capsulesTitle}</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.capsulesSub}</p>
      </div>

      <section aria-label={t.areasTitle}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {KNOWLEDGE_AREAS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setArea(area === a.id ? "all" : a.id)}
              aria-pressed={area === a.id}
              className={`rounded-2xl border px-3 py-3 text-left ${
                area === a.id
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <span className="block text-sm font-bold text-[var(--text)]">{a.title[lang]}</span>
              <span className="mt-0.5 block text-xs leading-snug text-[var(--dim)]">{a.examples[lang]}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-[var(--text)]">{t.exploreCapsules}</h3>
        <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-strong)]">
          {t.formationTp}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {shown.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setOpen(c)}
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)] text-left"
            aria-label={`${c.title[lang]} — ${c.minutes} ${t.min} · ${levelLabel(c.level, t)}`}
          >
            <CapsuleThumb capsule={c} />
            <span className="block p-3">
              <span className="block text-[15px] font-bold leading-snug text-[var(--text)]">{c.title[lang]}</span>
              <span className="mt-1 block text-xs text-[var(--dim)]">
                {c.minutes} {t.min} · {levelLabel(c.level, t)}
              </span>
              <span className="mt-0.5 block text-xs font-semibold text-[var(--accent-strong)]">
                {areaTitle(c.area, lang)}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
