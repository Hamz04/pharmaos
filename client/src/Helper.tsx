// Educational AI helper with a hard safety boundary: it answers training
// questions only, across the six knowledge areas, and never makes real
// dispensing decisions. The boundary is enforced server-side (askHelper)
// and shown visibly here: banner, allowed/refused examples, and a label
// on every answer.

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";

const FIELDS = actionFields<typeof Actions>();
import type { Lang } from "./content";
import { STRINGS } from "./strings";

interface Turn {
  role: "user" | "helper";
  text: string;
  category?: "educational" | "dispensing" | "offtopic";
}

export function AiHelper({ token, lang }: { token: string; lang: Lang }) {
  const t = STRINGS[lang];
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const ask = useMutation({
    mutationFn: async (question: string) =>
      await api.askHelper({ token, lang, question }),
    onSuccess: (data) => {
      setTurns((prev) => [
        ...prev,
        { role: "helper", text: data.answer, category: data.category },
      ]);
    },
    onError: (err) => setError(err.message),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const question = draft.trim();
    if (!question || ask.isPending) return;
    setError(null);
    setTurns((prev) => [...prev, { role: "user", text: question }]);
    setDraft("");
    ask.mutate(question);
  }

  function askExample(text: string) {
    if (ask.isPending) return;
    setError(null);
    setTurns((prev) => [...prev, { role: "user", text }]);
    ask.mutate(text);
  }

  const canExample1 =
    lang === "fr"
      ? "Comment compter 30 capsules dans un exercice de formation ?"
      : "How do I count 30 capsules in a training exercise?";
  const canExample2 =
    lang === "fr"
      ? "Quelle est la différence entre un comprimé et une capsule ?"
      : "What is the difference between a tablet and a capsule?";

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">{t.helperTitle}</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.helperSub}</p>
      </div>

      <section
        aria-label={t.helperBoundaryTitle}
        className="rounded-2xl border-2 border-[var(--warn)] bg-[var(--warn-soft)] p-4"
      >
        <h3 className="font-bold text-[var(--text)]">⚠ {t.helperBoundaryTitle}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--text)]">{t.helperBoundary}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[var(--surface)] p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent-strong)]">{t.helperCanTitle}</p>
            <button
              type="button"
              onClick={() => askExample(canExample1)}
              className="mt-1.5 block text-left text-sm font-medium text-[var(--text)] underline decoration-[var(--accent)] underline-offset-2"
            >
              {t.helperCan1}
            </button>
            <button
              type="button"
              onClick={() => askExample(canExample2)}
              className="mt-1.5 block text-left text-sm font-medium text-[var(--text)] underline decoration-[var(--accent)] underline-offset-2"
            >
              {t.helperCan2}
            </button>
          </div>
          <div className="rounded-xl bg-[var(--surface)] p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--danger)]">{t.helperCantTitle}</p>
            <p className="mt-1.5 text-sm text-[var(--text)]">{t.helperCant1}</p>
          </div>
        </div>
      </section>

      {turns.length > 0 && (
        <div className="space-y-3" aria-live="polite">
          {turns.map((turn, i) =>
            turn.role === "user" ? (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-br-md bg-[var(--accent)] px-4 py-3 text-[15px] text-white">
                  <span className="mb-0.5 block text-xs font-bold opacity-80">{t.helperYou}</span>
                  {turn.text}
                </p>
              </div>
            ) : (
              <div key={i} className="flex justify-start">
                <div
                  className={`max-w-[85%] rounded-2xl rounded-bl-md px-4 py-3 text-[15px] ${
                    turn.category === "dispensing"
                      ? "bg-[var(--danger-soft)] text-[var(--text)]"
                      : "bg-[var(--surface-alt)] text-[var(--text)]"
                  }`}
                >
                  <span
                    className={`mb-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${
                      turn.category === "dispensing"
                        ? "bg-[var(--danger)] text-white"
                        : "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    }`}
                  >
                    {turn.category === "dispensing" ? t.helperRefused : t.helperEducational}
                  </span>
                  <p className="leading-relaxed">{turn.text}</p>
                </div>
              </div>
            ),
          )}
          {ask.isPending && <p className="text-sm text-[var(--dim)]">{t.helperThinking}</p>}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}

      <form onSubmit={submit} className="flex gap-2">
        <label className="sr-only" htmlFor="helper-q">
          {t.helperTitle}
        </label>
        <input
          id="helper-q"
          {...FIELDS.askHelper.question}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.helperPlaceholder}
          className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--text)]"
        />
        <button
          type="submit"
          disabled={ask.isPending || !draft.trim()}
          className="shrink-0 rounded-xl bg-[var(--accent)] px-5 py-2.5 font-bold text-white disabled:opacity-60"
        >
          {t.helperAsk}
        </button>
      </form>
    </div>
  );
}
