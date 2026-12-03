// Engineering log page: renders ENG_LOG_TEXT (the same source as the
// downloadable .txt) in readable sections.

import { ENG_LOG_TEXT } from "./engLogText";
import type { Lang } from "./content";
import { STRINGS } from "./strings";

export function EngineeringLog({ lang }: { lang: Lang }) {
  const t = STRINGS[lang];

  function download() {
    const blob = new Blob([ENG_LOG_TEXT], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pharmaos-engineering-log.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Split into sections on the dashed separators / numbered headings.
  const blocks = ENG_LOG_TEXT.split(/\n-{10,}\n/);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">{t.logTitle}</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.logSub}</p>
      </div>
      <button
        type="button"
        onClick={download}
        className="rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white"
      >
        ⬇ {t.downloadLog}
      </button>
      <div className="space-y-4">
        {blocks.map((block, i) => (
          <section
            key={i}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--text)]">
              {block.trim()}
            </pre>
          </section>
        ))}
      </div>
    </div>
  );
}
