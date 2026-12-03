import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import { KNOWLEDGE_AREAS, MODULES, type Lang, type Module, type VisualSpec } from "./content";
import { LESSON_CHECKS, MIN_LESSON_DWELL_SECONDS } from "./checks";
import { STRINGS } from "./strings";
import { PillTrainer } from "./Trainer";
import { CoverMotif, LessonDiagram, QuestionVisual } from "./Visuals";
import heroImg from "./assets/hero-counter.webp";
import counterImg from "./assets/cover-counter.webp";
import countingImg from "./assets/cover-counting.webp";
import inventoryImg from "./assets/cover-inventory.webp";
import safeImg from "./assets/cover-safe.webp";
import shieldImg from "./assets/cover-shield.webp";
import serviceImg from "./assets/cover-service.webp";
import preparationsImg from "./assets/cover-preparations.webp";
import ramqImg from "./assets/cover-ramq.webp";

type Progress = ApiResponse<typeof api, "getMyProgress">;
type QuizStat = Progress["quizzes"][number];

export function imageForCover(cover: Module["cover"]): string | null {
  switch (cover) {
    case "counter":
      return counterImg;
    case "counting":
      return countingImg;
    case "inventory":
      return inventoryImg;
    case "safe":
      return safeImg;
    case "shield":
      return shieldImg;
    case "service":
      return serviceImg;
    case "preparations":
      return preparationsImg;
    case "ramq":
      return ramqImg;
    case "hero":
      return heroImg;
    default:
      return null;
  }
}

export function coverImage(module: Module): string | null {
  return imageForCover(module.cover);
}

function quizStat(progress: Progress | undefined, id: string): QuizStat | undefined {
  return progress?.quizzes.find((q) => q.quizId === id);
}

/** Spaced-repetition intervals (days) after completion / last review. */
const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30];

interface ReviewItem {
  module: Module;
  due: boolean;
  nextDate: Date;
  reviewCount: number;
}

function reviewItems(progress: Progress | undefined): ReviewItem[] {
  if (!progress) return [];
  const now = Date.now();
  const items: ReviewItem[] = [];
  for (const completion of progress.completions) {
    const module = MODULES.find((m) => m.id === completion.moduleId);
    if (!module) continue;
    const review = progress.reviews.find((r) => r.moduleId === completion.moduleId);
    const reviewCount = review?.count ?? 0;
    const anchor = review
      ? new Date(review.lastReviewedAt).getTime()
      : new Date(completion.completedAt).getTime();
    const intervalDays =
      REVIEW_INTERVALS_DAYS[Math.min(reviewCount, REVIEW_INTERVALS_DAYS.length - 1)] ?? 30;
    const nextDate = new Date(anchor + intervalDays * 24 * 3600 * 1000);
    items.push({ module, due: now >= nextDate.getTime(), nextDate, reviewCount });
  }
  return items.sort((a, b) => a.nextDate.getTime() - b.nextDate.getTime());
}

function pct(score: number, total: number): number {
  return total > 0 ? Math.round((score / total) * 100) : 0;
}

export function ModuleCover({ module, className }: { module: Module; className?: string }) {
  const img = coverImage(module);
  if (img) {
    return (
      <img
        src={img}
        alt=""
        className={className ?? "h-32 w-full rounded-t-2xl object-cover object-center"}
        loading="lazy"
      />
    );
  }
  return (
    <div className={className ?? "h-32 w-full overflow-hidden rounded-t-2xl"} aria-hidden>
      <CoverMotif kind={module.cover === "safe" ? "safe" : "shield"} />
    </div>
  );
}

export function AssistantHome({
  token,
  lang,
  name,
  onOpenModule,
  onOpenQuiz,
}: {
  token: string;
  lang: Lang;
  name: string;
  onOpenModule: (m: Module) => void;
  onOpenQuiz: (m: Module) => void;
}) {
  const t = STRINGS[lang];
  const queryClient = useQueryClient();
  const progress = useQuery({
    queryKey: ["my-progress", token],
    queryFn: () => api.getMyProgress({ token }),
  });
  const data = progress.data;
  const doneCount = data?.completedModules.length ?? 0;
  const reviews = reviewItems(data);
  const dueReviews = reviews.filter((r) => r.due);
  const upcomingReviews = reviews.filter((r) => !r.due);

  const logReview = useMutation({
    mutationFn: async (moduleId: Module["id"]) =>
      await api.logReview({ token, moduleId }),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ["my-progress", token] }),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-alt)] p-5 shadow-[0_16px_44px_-28px_rgba(63,98,18,0.45)] sm:p-6">
        <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-[var(--text)]">
          {t.hello}, {name.split(" ")[0]}
        </h2>
        {progress.isPending ? (
          <p className="mt-1 text-sm text-[var(--dim)]">{t.loading}</p>
        ) : progress.isError ? null : (
          <>
            <div className="mt-1.5 flex items-baseline justify-between gap-3">
              <p className="text-sm text-[var(--dim)]">
                {t.progress} : {doneCount}/{MODULES.length} {t.modulesCompleted}
              </p>
              <p className="text-lg font-extrabold tabular-nums text-[var(--accent-strong)]">
                {Math.round((doneCount / MODULES.length) * 100)} %
              </p>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--surface)]">
              <div
                className="h-full rounded-full bg-[var(--accent-bright)] transition-all duration-500"
                style={{ width: `${(doneCount / MODULES.length) * 100}%` }}
              />
            </div>
          </>
        )}
      </div>

      {progress.isError && (
        <div role="alert" className="rounded-2xl bg-[var(--danger-soft)] px-5 py-4">
          <p className="text-sm text-[var(--danger)]">{t.loadError}</p>
          <button
            type="button"
            onClick={() => void progress.refetch()}
            className="mt-2 rounded-lg bg-[var(--danger)] px-4 py-2 text-sm font-bold text-white"
          >
            {t.retry}
          </button>
        </div>
      )}

      <PillTrainer token={token} lang={lang} />

      {data && data.pill.sessions > 0 && (
        <section aria-label={t.yourStats} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
          <h3 className="text-base font-bold text-[var(--text)]">{t.yourStats} — {t.trainerTitle}</h3>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[var(--surface-alt)] px-2 py-3">
              <p className="text-2xl font-extrabold text-[var(--text)]">{data.pill.sessions}</p>
              <p className="text-xs text-[var(--dim)]">{t.sessions}</p>
            </div>
            <div className="rounded-xl bg-[var(--surface-alt)] px-2 py-3">
              <p className="text-2xl font-extrabold text-[var(--text)]">{data.pill.exact}</p>
              <p className="text-xs text-[var(--dim)]">{t.exactCounts}</p>
            </div>
            <div className="rounded-xl bg-[var(--surface-alt)] px-2 py-3">
              <p className="text-2xl font-extrabold text-[var(--text)]">
                {data.pill.accuracy != null ? `${data.pill.accuracy} %` : "—"}
              </p>
              <p className="text-xs text-[var(--dim)]">{t.accuracy}</p>
            </div>
          </div>
          {data.pill.recent.length > 0 && (
            <>
              <h4 className="mt-4 text-sm font-semibold text-[var(--text)]">{t.recentSessions}</h4>
              <ul className="mt-2 divide-y divide-[var(--border)]">
                {data.pill.recent.map((s, i) => (
                  <li key={i} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-[var(--text)]">
                      {s.target} {t.tablets} · {s.seconds}s
                    </span>
                    <span
                      className={`font-semibold ${s.correct ? "text-[var(--accent-strong)]" : "text-[var(--danger)]"}`}
                    >
                      {s.correct ? t.exactCount : `${t.youCounted} ${s.counted}`}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {data && reviews.length > 0 && (
        <section
          aria-label={t.reviewTitle}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]"
        >
          <h3 className="text-base font-bold text-[var(--text)]">{t.reviewTitle}</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">{t.reviewSub}</p>
          {dueReviews.length > 0 && (
            <ul className="mt-3 space-y-3">
              {dueReviews.map((item) => (
                <li
                  key={item.module.id}
                  className="rounded-xl bg-[var(--warn-soft)] px-4 py-3"
                >
                  <p className="text-sm font-bold text-[var(--text)]">
                    ⏰ {t.reviewDue} — {item.module.title[lang]}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--dim)]">
                    {item.reviewCount} {t.reviewsDoneLabel}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        logReview.mutate(item.module.id);
                        onOpenModule(item.module);
                      }}
                      className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-bold text-white"
                    >
                      {t.reviewNowBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logReview.mutate(item.module.id);
                        onOpenQuiz(item.module);
                      }}
                      className="rounded-lg border border-[var(--accent)] px-3 py-2 text-sm font-semibold text-[var(--accent-strong)]"
                    >
                      {t.reviewQuizBtn}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {upcomingReviews.length > 0 && (
            <ul className="mt-3 divide-y divide-[var(--border)]">
              {upcomingReviews.map((item) => (
                <li key={item.module.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span className="text-[var(--text)]">{item.module.title[lang]}</span>
                  <span className="text-right text-[var(--dim)]">
                    {t.reviewUpcoming} :{" "}
                    {item.nextDate.toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", {
                      month: "short",
                      day: "numeric",
                    })}
                    {" · "}
                    {item.reviewCount} {t.reviewsDoneLabel}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-label={t.modules}>
        <h3 className="text-lg font-bold text-[var(--text)]">{t.modules}</h3>
        {progress.isPending ? (
          <p className="mt-3 text-sm text-[var(--dim)]">{t.loading}</p>
        ) : progress.isError ? null : (
          <div className="mt-3 space-y-4">
            {MODULES.map((m, idx) => {
              const done = data?.completedModules.includes(m.id) ?? false;
              const qs = quizStat(data, m.id);
              return (
                <article
                  key={m.id}
                  className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]"
                >
                  <ModuleCover module={m} />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[var(--dim)]">
                          Module {idx + 1} · {KNOWLEDGE_AREAS.find((a) => a.id === m.area)?.title[lang] ?? m.area} · {m.minutes} {t.min} · {m.quiz.length} {t.question.toLowerCase()}s
                        </p>
                        <h4 className="mt-0.5 font-bold text-[var(--text)]">{m.title[lang]}</h4>
                        <p className="mt-1 text-sm text-[var(--dim)]">{m.summary[lang]}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                          done
                            ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                            : "bg-[var(--surface-alt)] text-[var(--dim)]"
                        }`}
                      >
                        {done ? `✓ ${t.moduleDone}` : t.moduleTodo}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[var(--dim)]">
                      {t.quiz} :{" "}
                      {qs ? (
                        <span className={qs.passed ? "font-semibold text-[var(--accent-strong)]" : "font-semibold text-[var(--warn)]"}>
                          {t.quizBest} {qs.bestScore}/{qs.total} ({pct(qs.bestScore, qs.total)} %) ·{" "}
                          {qs.passed ? t.quizPassed : t.quizNotPassed} · {qs.attempts} {t.attempts}
                        </span>
                      ) : (
                        t.quizNotTaken
                      )}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenModule(m)}
                        className="rounded-xl bg-[var(--accent)] px-4 py-2.5 font-bold text-white"
                      >
                        {t.readModule}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenQuiz(m)}
                        className="rounded-xl border border-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--accent-strong)]"
                      >
                        {t.takeQuiz}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

interface LessonState {
  dwell: number;
  scrolled: boolean;
  checkPassed: boolean;
}

function LessonCard({
  token,
  lang,
  module,
  lessonIndex,
  initial,
  onState,
}: {
  token: string;
  lang: Lang;
  module: Module;
  lessonIndex: number;
  initial: LessonState;
  onState: (index: number, state: LessonState) => void;
}) {
  const t = STRINGS[lang];
  const lesson = module.lessons[lessonIndex];
  const check = LESSON_CHECKS[module.id][lessonIndex];
  const [dwell, setDwell] = useState(initial.dwell);
  const [scrolled, setScrolled] = useState(initial.scrolled);
  const [checkPassed, setCheckPassed] = useState(initial.checkPassed);
  const [picked, setPicked] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; why: string } | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ dwell: initial.dwell, scrolled: initial.scrolled });
  const visibleRef = useRef(false);

  const record = useMutation({
    mutationFn: async (args: { dwellSeconds: number; scrolledToBottom: boolean }) =>
      await api.recordLessonProgress({
        token,
        moduleId: module.id,
        lessonIndex,
        dwellSeconds: args.dwellSeconds,
        scrolledToBottom: args.scrolledToBottom,
      }),
  });
  const recordRef = useRef(record.mutate);
  recordRef.current = record.mutate;

  // Dwell timer: accumulate seconds while the lesson is on screen, and
  // push progress to the server every 5 seconds and on exit.
  useEffect(() => {
    const el = articleRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    const interval = window.setInterval(() => {
      if (visibleRef.current && !document.hidden) {
        stateRef.current.dwell += 1;
        setDwell(stateRef.current.dwell);
        if (stateRef.current.dwell % 5 === 0) {
          recordRef.current({
            dwellSeconds: stateRef.current.dwell,
            scrolledToBottom: stateRef.current.scrolled,
          });
        }
      }
    }, 1000);
    return () => {
      observer.disconnect();
      window.clearInterval(interval);
      recordRef.current({
        dwellSeconds: stateRef.current.dwell,
        scrolledToBottom: stateRef.current.scrolled,
      });
    };
  }, [lessonIndex]);

  // Scroll-to-bottom detection for this lesson.
  useEffect(() => {
    const el = bottomRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !stateRef.current.scrolled) {
          stateRef.current.scrolled = true;
          setScrolled(true);
          recordRef.current({
            dwellSeconds: stateRef.current.dwell,
            scrolledToBottom: true,
          });
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [lessonIndex]);

  useEffect(() => {
    onState(lessonIndex, { dwell, scrolled, checkPassed });
  }, [dwell, scrolled, checkPassed, lessonIndex, onState]);

  const grade = useMutation({
    mutationFn: async (answer: number) =>
      await api.checkLessonAnswer({ token, moduleId: module.id, lessonIndex, answer }),
    onSuccess: (data, answer) => {
      setPicked(answer);
      setFeedback({ correct: data.correct, why: data.why[lang] });
      if (data.correct) setCheckPassed(true);
    },
  });

  if (!lesson || !check) return null;
  const dwellOk = dwell >= MIN_LESSON_DWELL_SECONDS;
  const dwellLeft = Math.max(0, MIN_LESSON_DWELL_SECONDS - dwell);

  return (
    <article
      ref={articleRef}
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]"
    >
      <h3 className="font-bold text-[var(--text)]">
        {lessonIndex + 1}. {lesson.title[lang]}
      </h3>
      {lesson.body[lang].map((para, j) => (
        <p key={j} className="mt-2 text-[15px] leading-relaxed text-[var(--text)]">
          {para}
        </p>
      ))}
      {lesson.diagram && (
        <div className="mt-4">
          <LessonDiagram id={lesson.diagram} lang={lang} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold" aria-label={t.readingProgress}>
        <span
          className={`rounded-full px-2.5 py-1 ${dwellOk ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]" : "bg-[var(--surface-alt)] text-[var(--dim)]"}`}
        >
          {dwellOk ? "✓ " : "⏱ "}
          {t.readingProgress} : {dwell}s{dwellOk ? "" : ` / ${MIN_LESSON_DWELL_SECONDS}${t.dwellNeeded}`}
          {dwellLeft > 0 ? ` (${dwellLeft}s)` : ""}
        </span>
        <span
          className={`rounded-full px-2.5 py-1 ${scrolled ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]" : "bg-[var(--surface-alt)] text-[var(--dim)]"}`}
        >
          {scrolled ? `✓ ${t.scrolledOk}` : t.scrollNeeded}
        </span>
        <span
          className={`rounded-full px-2.5 py-1 ${checkPassed ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]" : "bg-[var(--surface-alt)] text-[var(--dim)]"}`}
        >
          {checkPassed ? `✓ ${t.checkPassedLabel}` : t.lessonCheck}
        </span>
      </div>

      {!checkPassed && (
        <div className="mt-4 rounded-xl bg-[var(--surface-alt)] px-4 py-3">
          <p className="text-sm font-bold text-[var(--text)]">{t.lessonCheck}</p>
          <p className="mt-1 text-[15px] font-medium text-[var(--text)]">{check.q[lang]}</p>
          <div className="mt-3 space-y-2">
            {check.options[lang].map((opt, oi) => (
              <button
                key={oi}
                type="button"
                disabled={grade.isPending}
                onClick={() => grade.mutate(oi)}
                aria-pressed={picked === oi}
                className={`block w-full rounded-xl border px-4 py-2.5 text-left text-[15px] ${
                  feedback && picked === oi && !feedback.correct
                    ? "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          {feedback && !feedback.correct && (
            <p role="status" className="mt-2 text-sm text-[var(--danger)]">
              ✗ {t.notQuite} {feedback.why}
            </p>
          )}
          {grade.isError && (
            <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{t.loadError}</p>
          )}
        </div>
      )}
      {checkPassed && feedback?.correct && (
        <p role="status" className="mt-3 rounded-xl bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-strong)]">
          ✓ {t.correct} {feedback.why}
        </p>
      )}
      <div ref={bottomRef} aria-hidden className="h-1" />
    </article>
  );
}

export function ModuleReader({
  token,
  lang,
  module,
  onBack,
  onQuiz,
}: {
  token: string;
  lang: Lang;
  module: Module;
  onBack: () => void;
  onQuiz: (m: Module) => void;
}) {
  const t = STRINGS[lang];
  const queryClient = useQueryClient();
  const [justDone, setJustDone] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const progress = useQuery({
    queryKey: ["my-progress", token],
    queryFn: () => api.getMyProgress({ token }),
  });
  const alreadyDone = progress.data?.completedModules.includes(module.id) ?? false;

  const initialStates: LessonState[] = module.lessons.map((_, i) => {
    const row = progress.data?.lessonProgress.find(
      (l) => l.moduleId === module.id && l.lessonIndex === i,
    );
    return {
      dwell: row?.dwellSeconds ?? 0,
      scrolled: row?.scrolledToBottom ?? false,
      checkPassed: row?.checkPassed ?? false,
    };
  });
  const [states, setStates] = useState<Record<number, LessonState>>({});
  const handleState = (index: number, state: LessonState) => {
    setStates((prev) =>
      prev[index]?.dwell === state.dwell &&
      prev[index]?.scrolled === state.scrolled &&
      prev[index]?.checkPassed === state.checkPassed
        ? prev
        : { ...prev, [index]: state },
    );
  };

  const complete = useMutation({
    mutationFn: async () => await api.completeModule({ token, moduleId: module.id }),
    onSuccess: () => {
      setJustDone(true);
      void queryClient.invalidateQueries({ queryKey: ["my-progress", token] });
    },
    onError: (err) => setCompleteError(err.message),
  });

  const done = alreadyDone || justDone;
  const effective = module.lessons.map(
    (_, i) => states[i] ?? initialStates[i] ?? { dwell: 0, scrolled: false, checkPassed: false },
  );
  const allGatesPassed =
    done ||
    effective.every(
      (s) => s.dwell >= MIN_LESSON_DWELL_SECONDS && s.scrolled && s.checkPassed,
    );
  const totalSeconds = effective.reduce((sum, s) => sum + s.dwell, 0);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-semibold text-[var(--accent-strong)]"
      >
        ← {t.back}
      </button>

      <div className="mt-3 overflow-hidden rounded-2xl border border-[var(--border)]">
        <ModuleCover module={module} className="h-40 w-full object-cover object-center" />
      </div>

      <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[var(--text)]">
        {module.title[lang]}
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {module.lessons.length} {t.lessons.toLowerCase()} · {module.minutes} {t.min} · {t.quiz} : {module.quiz.length} {t.question.toLowerCase()}s
      </p>

      {!done && (
        <div className="mt-3 rounded-2xl bg-[var(--surface-alt)] px-4 py-3">
          <p className="text-sm font-bold text-[var(--text)]">{t.gatesTitle}</p>
          <p className="mt-0.5 text-sm text-[var(--dim)]">{t.gatesBody}</p>
          <p className="mt-1 text-sm font-semibold text-[var(--text)]">
            {t.timeSpent} : {Math.floor(totalSeconds / 60)} min {totalSeconds % 60}s
          </p>
        </div>
      )}

      {progress.isPending ? (
        <p className="mt-5 text-sm text-[var(--dim)]">{t.loading}</p>
      ) : (
        <div className="mt-5 space-y-4">
          {module.lessons.map((_lesson, i) => (
            <LessonCard
              key={`${module.id}-${i}`}
              token={token}
              lang={lang}
              module={module}
              lessonIndex={i}
              initial={initialStates[i] ?? { dwell: 0, scrolled: false, checkPassed: false }}
              onState={handleState}
            />
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {done ? (
          <p className="rounded-xl bg-[var(--accent-soft)] px-4 py-2.5 font-semibold text-[var(--accent-strong)]">
            ✓ {t.markedDone}
          </p>
        ) : (
          <button
            type="button"
            disabled={!allGatesPassed || complete.isPending}
            onClick={() => {
              setCompleteError(null);
              complete.mutate();
            }}
            className="rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            {complete.isPending ? t.saving : t.markDone}
          </button>
        )}
        <button
          type="button"
          onClick={() => onQuiz(module)}
          className="rounded-xl border border-[var(--accent)] px-5 py-3 font-semibold text-[var(--accent-strong)]"
        >
          {t.takeQuiz} →
        </button>
      </div>
      {completeError && (
        <p role="alert" className="mt-2 rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
          {completeError}
        </p>
      )}
    </div>
  );
}

function kindBadge(kind: Module["quiz"][number]["kind"], t: (typeof STRINGS)["fr"]): string {
  switch (kind) {
    case "spot":
      return t.spotLabel;
    case "timed":
      return t.timedLabel;
    case "count":
      return t.countLabel;
    default:
      return t.scenario;
  }
}

/** Returns the visual spec with its tappable rows/cells in shuffled order. */
function shuffledVisual(
  visual: VisualSpec | undefined,
  order: number[] | undefined,
): VisualSpec | undefined {
  if (!visual || !order) return visual;
  const reorder = <T,>(items: T[]): T[] =>
    order.map((orig) => items[orig]).filter((x): x is T => x !== undefined);
  switch (visual.type) {
    case "card":
      return { ...visual, rows: reorder(visual.rows) };
    case "register":
      return { ...visual, rows: reorder(visual.rows) };
    case "pilulier":
      return { ...visual, cells: reorder(visual.cells) };
    default:
      return visual;
  }
}

export function QuizRunner({
  token,
  lang,
  module,
  onBack,
}: {
  token: string;
  lang: Lang;
  module: Module;
  onBack: () => void;
}) {
  const t = STRINGS[lang];
  const queryClient = useQueryClient();
  const [attempt, setAttempt] = useState<{
    attemptToken: string;
    questionOrder: number[];
    optionOrders: number[][];
  } | null>(null);
  const [attemptError, setAttemptError] = useState(false);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [reveal, setReveal] = useState<{
    correct: boolean;
    correctShuffled: number;
    why: string;
  } | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState<{
    score: number;
    total: number;
    passed: boolean;
  } | null>(null);
  const timerRef = useRef<number | null>(null);

  const startAttempt = useMutation({
    mutationFn: async () => await api.startQuizAttempt({ token, quizId: module.id }),
    onSuccess: (data) => {
      setAttempt(data);
      setAttemptError(false);
    },
    onError: () => setAttemptError(true),
  });
  const startRef = useRef(startAttempt.mutate);
  startRef.current = startAttempt.mutate;

  // Every mount (and every retake) starts a fresh, freshly shuffled attempt.
  useEffect(() => {
    startRef.current();
  }, [module.id]);

  const originalIndex = attempt?.questionOrder[idx];
  const question =
    originalIndex !== undefined ? module.quiz[originalIndex] : undefined;
  const optionOrder = attempt?.optionOrders[idx];
  const revealed = reveal !== null;
  const isLast = attempt ? idx === attempt.questionOrder.length - 1 : false;

  const revealAnswer = useMutation({
    mutationFn: async (pickedValue: number) =>
      await api.revealQuizAnswer({
        token,
        attemptToken: attempt?.attemptToken ?? "",
        position: idx,
        picked: pickedValue,
      }),
    onSuccess: (data, pickedValue) => {
      setPicked(pickedValue >= 0 ? pickedValue : null);
      if (pickedValue < 0) setTimedOut(true);
      setReveal({
        correct: data.correct,
        correctShuffled: data.correctShuffled,
        why: data.why[lang],
      });
    },
  });
  const revealRef = useRef(revealAnswer.mutate);
  revealRef.current = revealAnswer.mutate;

  const submit = useMutation({
    mutationFn: async (finalAnswers: number[]) =>
      await api.submitQuiz({
        token,
        quizId: module.id,
        attemptToken: attempt?.attemptToken ?? "",
        answers: finalAnswers,
      }),
    onSuccess: (data) => {
      setSubmitted(data);
      void queryClient.invalidateQueries({ queryKey: ["my-progress", token] });
    },
  });

  // Countdown for timed questions: runs only while unanswered.
  useEffect(() => {
    if (!question || question.kind !== "timed" || revealed || submitted || revealAnswer.isPending) {
      setSecondsLeft(null);
      return;
    }
    const limit = question.timeLimit ?? 20;
    setSecondsLeft(limit);
    const started = Date.now();
    timerRef.current = window.setInterval(() => {
      const left = limit - Math.floor((Date.now() - started) / 1000);
      if (left <= 0) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setSecondsLeft(0);
        revealRef.current(-1);
      } else {
        setSecondsLeft(left);
      }
    }, 250);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [idx, question, revealed, submitted, revealAnswer.isPending]);

  if (attemptError) {
    return (
      <div role="alert" className="rounded-2xl bg-[var(--danger-soft)] px-5 py-4">
        <p className="text-sm text-[var(--danger)]">{t.loadError}</p>
        <button
          type="button"
          onClick={() => startAttempt.mutate()}
          className="mt-2 rounded-lg bg-[var(--danger)] px-4 py-2 text-sm font-bold text-white"
        >
          {t.retry}
        </button>
      </div>
    );
  }

  if (!attempt || !question || !optionOrder) {
    return <p className="text-sm text-[var(--dim)]">{t.loading}</p>;
  }

  function choose(optionIdx: number) {
    if (revealed || revealAnswer.isPending) return;
    revealAnswer.mutate(optionIdx);
  }

  function next() {
    if (!revealed) return;
    const answerValue = timedOut ? -1 : (picked ?? -1);
    const nextAnswers = [...answers, answerValue];
    if (isLast) {
      submit.mutate(nextAnswers);
    } else {
      setAnswers(nextAnswers);
      setPicked(null);
      setReveal(null);
      setTimedOut(false);
      setIdx(idx + 1);
    }
  }

  function restart() {
    setIdx(0);
    setAnswers([]);
    setPicked(null);
    setReveal(null);
    setTimedOut(false);
    setSubmitted(null);
    setAttempt(null);
    startAttempt.mutate();
  }

  if (submitted) {
    const percent = pct(submitted.score, submitted.total);
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <p
          className={`text-5xl font-extrabold ${submitted.passed ? "text-[var(--accent)]" : "text-[var(--warn)]"}`}
        >
          {submitted.score}/{submitted.total}
        </p>
        <p className="mt-1 text-lg font-bold text-[var(--text)]">{percent} %</p>
        <p className="mt-2 text-[var(--text)]">
          {submitted.passed ? `✓ ${t.quizDonePass}` : t.quizDoneFail}
        </p>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.passMark}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white"
          >
            {t.backToModules}
          </button>
          <button
            type="button"
            onClick={restart}
            className="rounded-xl border border-[var(--border)] px-5 py-3 font-semibold text-[var(--text)]"
          >
            {t.retake}
          </button>
        </div>
      </div>
    );
  }

  const isSpot = question.kind === "spot";
  const displayOptions = optionOrder
    .map((orig) => question.options[lang][orig])
    .filter((x): x is string => x !== undefined);
  const displayVisual = shuffledVisual(question.visual, isSpot ? optionOrder : undefined);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-semibold text-[var(--accent-strong)]"
      >
        ← {t.back}
      </button>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-extrabold text-[var(--text)]">
          {t.quiz} — {module.title[lang]}
        </h2>
        <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-strong)]">
          {kindBadge(question.kind, t)}
        </span>
      </div>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {t.question} {idx + 1} {t.of} {attempt.questionOrder.length} · {t.passMark}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]">
        <div
          className="h-full bg-[var(--accent-bright)] transition-all"
          style={{ width: `${((idx + (revealed ? 1 : 0)) / attempt.questionOrder.length) * 100}%` }}
        />
      </div>

      {question.kind === "timed" && secondsLeft !== null && !revealed && (
        <div className="mt-3" role="timer" aria-label={`${t.timeLeft} : ${secondsLeft} ${t.secondsShort}`}>
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--dim)]">
            <span>{t.timeLeft}</span>
            <span className={secondsLeft <= 5 ? "text-[var(--danger)]" : ""}>
              {secondsLeft} {t.secondsShort}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]">
            <div
              className={`h-full transition-all ${secondsLeft <= 5 ? "bg-[var(--danger)]" : "bg-[var(--warn)]"}`}
              style={{ width: `${(secondsLeft / (question.timeLimit ?? 20)) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_12px_40px_-24px_rgba(63,98,18,0.35)]">
        {question.scenario && (
          <p className="text-[15px] leading-relaxed text-[var(--text)]">
            <span className="font-bold text-[var(--accent-strong)]">{t.scenario} — </span>
            {question.scenario[lang]}
          </p>
        )}

        {displayVisual && (
          <div className="mt-4">
            <QuestionVisual
              visual={displayVisual}
              lang={lang}
              picked={picked}
              answer={reveal ? reveal.correctShuffled : -1}
              onPick={isSpot ? choose : undefined}
            />
          </div>
        )}

        <p className="mt-4 text-base font-semibold text-[var(--text)]">{question.q[lang]}</p>
        {isSpot && !revealed && (
          <p className="mt-1 text-sm text-[var(--dim)]">{t.tapHintSpot}</p>
        )}

        {!isSpot && (
          <div className="mt-4 space-y-2">
            {displayOptions.map((opt, oi) => {
              const isPicked = picked === oi;
              const isAnswer = reveal !== null && reveal.correctShuffled === oi;
              return (
                <button
                  key={oi}
                  type="button"
                  onClick={() => choose(oi)}
                  aria-pressed={isPicked}
                  disabled={revealed || revealAnswer.isPending}
                  className={`block w-full rounded-xl border px-4 py-3 text-left text-[15px] ${
                    revealed && isAnswer
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--text)]"
                      : revealed && isPicked
                        ? "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
                  }`}
                >
                  {opt}
                  {revealed && isAnswer ? " ✓" : ""}
                  {revealed && isPicked && !isAnswer ? " ✗" : ""}
                </button>
              );
            })}
          </div>
        )}

        {revealed && reveal && (
          <div role="status" className="mt-4 rounded-xl bg-[var(--surface-alt)] px-4 py-3">
            <p className="font-semibold text-[var(--text)]">
              {timedOut
                ? `⏱ ${t.timeUp}`
                : reveal.correct
                  ? `✓ ${t.correct}`
                  : `✗ ${t.notQuite}`}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--text)]">{reveal.why}</p>
            <button
              type="button"
              onClick={next}
              disabled={submit.isPending}
              className="mt-3 rounded-xl bg-[var(--accent)] px-5 py-2.5 font-bold text-white disabled:opacity-60"
            >
              {submit.isPending ? t.saving : isLast ? t.seeResult : `${t.next} →`}
            </button>
            {submit.isError && (
              <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{t.loadError}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
