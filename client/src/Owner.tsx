import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { MODULES, type Lang } from "./content";
import { STRINGS } from "./strings";

const FIELDS = actionFields<typeof Actions>();
type Dashboard = ApiResponse<typeof api, "getTeamDashboard">;
type AssistantRow = Dashboard["assistants"][number];

function fmtDate(iso: string | null, lang: Lang): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function moduleTitle(id: string, lang: Lang): string {
  return MODULES.find((m) => m.id === id)?.title[lang] ?? id;
}

export function fmtDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0 min";
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min ${s}s`;
  return `${s}s`;
}

function AssistantCard({
  row,
  totalModules,
  lang,
  onRemove,
  removing,
}: {
  row: AssistantRow;
  totalModules: number;
  lang: Lang;
  onRemove: (id: number) => void;
  removing: boolean;
}) {
  const t = STRINGS[lang];
  const [confirming, setConfirming] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const passedQuizzes = row.quizzes.filter((q) => q.passed).length;
  const completionPct =
    totalModules > 0 ? Math.round((row.modulesDone / totalModules) * 100) : 0;

  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="font-bold text-[var(--text)]">{row.name}</h4>
          <p className="text-sm text-[var(--dim)]">{row.email}</p>
          <p className="mt-0.5 text-xs text-[var(--dim)]">
            {t.joined} {fmtDate(row.joinedAt, lang)} · {t.lastActive} :{" "}
            {row.lastActivityAt ? fmtDate(row.lastActivityAt, lang) : t.never}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
            completionPct === 100
              ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
              : "bg-[var(--surface-alt)] text-[var(--dim)]"
          }`}
        >
          {row.modulesDone}/{totalModules}
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]">
        <div
          className="h-full rounded-full bg-[var(--accent)]"
          style={{ width: `${completionPct}%` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
        <div className="rounded-xl bg-[var(--surface-alt)] px-3 py-2.5">
          <p className="text-xs text-[var(--dim)]">{t.quizScores}</p>
          <p className="font-bold text-[var(--text)]">
            {passedQuizzes}/{totalModules} {t.quizPassed.toLowerCase()}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--surface-alt)] px-3 py-2.5">
          <p className="text-xs text-[var(--dim)]">{t.pillAccuracy}</p>
          <p className="font-bold text-[var(--text)]">
            {row.pillAccuracy != null
              ? `${row.pillAccuracy} % (${row.pillSessions} ${t.sessions.toLowerCase()})`
              : "—"}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--surface-alt)] px-3 py-2.5">
          <p className="text-xs text-[var(--dim)]">{t.timeOnModule}</p>
          <p className="font-bold text-[var(--text)]">{fmtDuration(row.totalTimeSeconds)}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
        >
          {t.detailFor} — {t.perModule}
        </button>
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--danger)]"
          >
            {t.remove}
          </button>
        ) : (
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[var(--text)]">{t.removeConfirm}</span>
            <button
              type="button"
              disabled={removing}
              onClick={() => onRemove(row.id)}
              className="rounded-lg bg-[var(--danger)] px-3 py-2 font-bold text-white disabled:opacity-60"
            >
              {t.confirmRemove}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-[var(--border)] px-3 py-2 font-semibold text-[var(--text)]"
            >
              {t.cancel}
            </button>
          </span>
        )}
      </div>

      {expanded && (
        <div className="mt-3 border-t border-[var(--border)]">
          <ul className="divide-y divide-[var(--border)]">
            {MODULES.map((m) => {
              const doneMod = row.completedModules.includes(m.id);
              const q = row.quizzes.find((x) => x.quizId === m.id);
              const mt = row.moduleTimes.find((x) => x.moduleId === m.id);
              return (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="text-[var(--text)]">{moduleTitle(m.id, lang)}</span>
                  <span className="text-right text-[var(--dim)]">
                    <span className={doneMod ? "font-semibold text-[var(--accent-strong)]" : ""}>
                      {doneMod ? `✓ ${t.done}` : t.notDone}
                    </span>
                    {" · "}
                    {q
                      ? `${t.quiz} ${q.bestScore}/${q.total}${q.passed ? ` ✓` : ""}`
                      : `${t.quiz} —`}
                    {" · "}
                    {t.timeSpent} : {mt ? fmtDuration(mt.seconds) : "—"}
                  </span>
                </li>
              );
            })}
          </ul>

          <h5 className="mt-4 text-sm font-bold text-[var(--text)]">
            {t.historyTitle} — {t.quiz}
          </h5>
          {row.attemptHistory.length === 0 ? (
            <p className="mt-1 text-sm text-[var(--dim)]">—</p>
          ) : (
            <ul className="mt-1 divide-y divide-[var(--border)]">
              {row.attemptHistory.map((a, i) => (
                <li key={i} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                  <span className="text-[var(--text)]">
                    {moduleTitle(a.quizId, lang)} · {t.attemptN} {a.attemptNumber}
                  </span>
                  <span className="text-right text-[var(--dim)]">
                    {fmtDate(a.createdAt, lang)} ·{" "}
                    <span className={a.passed ? "font-semibold text-[var(--accent-strong)]" : "font-semibold text-[var(--warn)]"}>
                      {a.score}/{a.total} {a.passed ? `✓ ${t.quizPassed}` : t.quizNotPassed}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <h5 className="mt-4 text-sm font-bold text-[var(--text)]">
            {t.historyTitle} — {t.trainerTitle}
          </h5>
          {row.pillHistory.length === 0 ? (
            <p className="mt-1 text-sm text-[var(--dim)]">—</p>
          ) : (
            <ul className="mt-1 divide-y divide-[var(--border)]">
              {row.pillHistory.map((s, i) => (
                <li key={i} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                  <span className="text-[var(--text)]">
                    {s.target} {t.tablets} · {s.seconds}s
                  </span>
                  <span className={`text-right font-semibold ${s.correct ? "text-[var(--accent-strong)]" : "text-[var(--danger)]"}`}>
                    {s.correct ? t.exactCount : `${t.youCounted} ${s.counted}`}
                  </span>
                  <span className="text-[var(--dim)]">{fmtDate(s.createdAt, lang)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}

type ExportData = ApiResponse<typeof api, "exportTeamRecord">;

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function downloadCsv(data: ExportData, lang: Lang) {
  const header = ["Assistant", "Courriel", "Date", "Type", "Détail", "Résultat"];
  const lines = data.records.map((r) =>
    [
      r.assistant,
      r.email,
      new Date(r.date).toLocaleString(lang === "fr" ? "fr-CA" : "en-CA"),
      r.type,
      r.detail,
      r.result,
    ]
      .map(csvEscape)
      .join(","),
  );
  const csv = "\uFEFF" + [header.map(csvEscape).join(","), ...lines].join("\r\n");
  // (BOM prefix so Excel reads the accented French text correctly)
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pharmaos-formation-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function OwnerDashboard({
  token,
  lang,
  pharmacyName,
}: {
  token: string;
  lang: Lang;
  pharmacyName: string;
}) {
  const t = STRINGS[lang];
  const queryClient = useQueryClient();
  const dash = useQuery({
    queryKey: ["team-dashboard", token],
    queryFn: () => api.getTeamDashboard({ token }),
  });

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [addedNote, setAddedNote] = useState<string | null>(null);
  const [report, setReport] = useState<ExportData | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const exportRecord = useMutation({
    mutationFn: async () => await api.exportTeamRecord({ token }),
    onError: (err) => setExportError(err.message),
  });

  async function exportCsv() {
    setExportError(null);
    try {
      const data = await exportRecord.mutateAsync();
      downloadCsv(data, lang);
    } catch {
      // onError above already surfaced the message.
    }
  }

  async function exportReport() {
    setExportError(null);
    try {
      const data = await exportRecord.mutateAsync();
      setReport(data);
    } catch {
      // onError above already surfaced the message.
    }
  }

  const addAssistant = useMutation({
    mutationFn: async () => await api.addAssistant({ token, name, email, password }),
    onSuccess: (row) => {
      setAddedNote(`${row.name} — ${row.email}`);
      setName("");
      setEmail("");
      setPassword("");
      void queryClient.invalidateQueries({ queryKey: ["team-dashboard", token] });
    },
    onError: (err) => setFormError(err.message),
  });

  const removeAssistant = useMutation({
    mutationFn: async (userId: number) =>
      await api.removeAssistant({ token, userId }),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ["team-dashboard", token] }),
  });

  function submitAdd(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setAddedNote(null);
    if (!name.trim() || !email.trim() || !password) {
      setFormError(t.fillAll);
      return;
    }
    addAssistant.mutate();
  }

  const data = dash.data;
  const assistants = data?.assistants ?? [];
  const avgModules =
    assistants.length > 0
      ? Math.round(
          (assistants.reduce((s, a) => s + a.modulesDone, 0) / assistants.length) * 10,
        ) / 10
      : 0;
  const totalPassed = assistants.reduce(
    (s, a) => s + a.quizzes.filter((q) => q.passed).length,
    0,
  );
  const pillAccuracies = assistants
    .map((a) => a.pillAccuracy)
    .filter((v): v is number => v != null);
  const avgPill =
    pillAccuracies.length > 0
      ? Math.round(
          (pillAccuracies.reduce((s, v) => s + v, 0) / pillAccuracies.length) * 10,
        ) / 10
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
          {t.ownerDash} — {pharmacyName}
        </h2>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.teamSub}</p>
      </div>

      {data && (
        <section aria-label={t.teamSummary} className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-4 text-center shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
            <p className="text-2xl font-extrabold text-[var(--text)]">{assistants.length}</p>
            <p className="text-xs text-[var(--dim)]">{t.team}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-4 text-center shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
            <p className="text-2xl font-extrabold text-[var(--text)]">
              {avgModules}/{data.totalModules}
            </p>
            <p className="text-xs text-[var(--dim)]">{t.avgCompletion}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-4 text-center shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
            <p className="text-2xl font-extrabold text-[var(--text)]">
              {avgPill != null ? `${avgPill} %` : "—"}
            </p>
            <p className="text-xs text-[var(--dim)]">{t.pillAccuracy}</p>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
        <h3 className="font-bold text-[var(--text)]">{t.exportTitle}</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.exportSub}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={exportRecord.isPending}
            onClick={() => void exportCsv()}
            className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-bold text-white disabled:opacity-60"
          >
            ⬇ {t.exportCsv}
          </button>
          <button
            type="button"
            disabled={exportRecord.isPending}
            onClick={() => void exportReport()}
            className="rounded-xl border border-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--accent-strong)] disabled:opacity-60"
          >
            {t.exportPdf}
          </button>
        </div>
        {exportError && (
          <p role="alert" className="mt-2 rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
            {exportError}
          </p>
        )}
      </section>

      {report && (
        <section
          aria-label={t.exportTitle}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)] print:border-none"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-extrabold text-[var(--text)]">
                PharmaOS — {t.exportTitle}
              </h3>
              <p className="text-sm text-[var(--dim)]">
                {report.pharmacyName} · {t.generatedOn}{" "}
                {new Date(report.generatedAt).toLocaleString(lang === "fr" ? "fr-CA" : "en-CA")}
              </p>
            </div>
            <div className="flex gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-bold text-white"
              >
                {t.printReport}
              </button>
              <button
                type="button"
                onClick={() => setReport(null)}
                className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
              >
                {t.closeReport}
              </button>
            </div>
          </div>
          {report.records.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--dim)]">{t.exportEmpty}</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--dim)]">
                    <th className="py-2 pr-2 font-semibold">{t.assistantCol}</th>
                    <th className="py-2 pr-2 font-semibold">{t.dateCol}</th>
                    <th className="py-2 pr-2 font-semibold">Type</th>
                    <th className="py-2 pr-2 font-semibold">{t.recordCol}</th>
                    <th className="py-2 font-semibold">{t.resultCol}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.records.map((r, i) => (
                    <tr key={i} className="border-b border-[var(--border)] align-top">
                      <td className="py-1.5 pr-2 text-[var(--text)]">{r.assistant}</td>
                      <td className="py-1.5 pr-2 whitespace-nowrap text-[var(--dim)]">
                        {new Date(r.date).toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className="py-1.5 pr-2 text-[var(--text)]">{r.type}</td>
                      <td className="py-1.5 pr-2 text-[var(--text)]">{r.detail}</td>
                      <td className="py-1.5 text-[var(--text)]">{r.result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
        <h3 className="font-bold text-[var(--text)]">{t.addAssistant}</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.addAssistantSub}</p>
        <form onSubmit={submitAdd} className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-[var(--text)]" htmlFor="add-name">
              {t.fullName}
            </label>
            <input
              id="add-name"
              {...FIELDS.addAssistant.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text)]" htmlFor="add-email">
              {t.email}
            </label>
            <input
              id="add-email"
              {...FIELDS.addAssistant.email}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text)]" htmlFor="add-password">
              {t.password}
            </label>
            <input
              id="add-password"
              {...FIELDS.addAssistant.password}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
            />
          </div>
          {formError && (
            <p role="alert" className="rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)] sm:col-span-3">
              {formError}
            </p>
          )}
          {addedNote && (
            <p role="status" className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm font-semibold text-[var(--accent-strong)] sm:col-span-3">
              ✓ {addedNote}
            </p>
          )}
          <button
            type="submit"
            disabled={addAssistant.isPending}
            className="rounded-xl bg-[var(--accent)] px-5 py-2.5 font-bold text-white disabled:opacity-60 sm:col-span-3 sm:justify-self-start"
          >
            {addAssistant.isPending ? t.saving : t.add}
          </button>
        </form>
      </section>

      <section aria-label={t.team}>
        <h3 className="text-lg font-bold text-[var(--text)]">
          {t.team} ({assistants.length}) · {totalPassed} {t.avgQuiz.toLowerCase()}
        </h3>
        {dash.isPending ? (
          <p className="mt-3 text-sm text-[var(--dim)]">{t.loading}</p>
        ) : dash.isError ? (
          <div role="alert" className="mt-3 rounded-2xl bg-[var(--danger-soft)] px-5 py-4">
            <p className="text-sm text-[var(--danger)]">{t.loadError}</p>
            <button
              type="button"
              onClick={() => void dash.refetch()}
              className="mt-2 rounded-lg bg-[var(--danger)] px-4 py-2 text-sm font-bold text-white"
            >
              {t.retry}
            </button>
          </div>
        ) : assistants.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-6 text-sm text-[var(--dim)]">
            {t.noAssistants}
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {assistants.map((row) => (
              <AssistantCard
                key={row.id}
                row={row}
                totalModules={data?.totalModules ?? MODULES.length}
                lang={lang}
                onRemove={(id) => removeAssistant.mutate(id)}
                removing={removeAssistant.isPending}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
