// PillTrainer — the pill-counting trainer shell.
//
// Training structure lives here: the prescription (drug, strength,
// quantity), the three difficulty levels, the timer, exact-count streaks,
// and the server-logged session (logPillSession) the owner dashboard
// reads. The counting itself is the hands-on 3D simulation in
// Trainer3D.tsx: sweep tablets with the spatula into groups of 5, then
// pour them into the vial.

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "./api";
import { TRAINER_MEDS, type Difficulty, type Lang } from "./content";
import { STRINGS } from "./strings";
import { Trainer3D, type Trainer3DHandle } from "./Trainer3D";
import countingImg from "./assets/cover-counting.webp";

interface Round {
  medName: string;
  target: number;
  pool: number;
}

/** Extra tablets poured onto the tray beyond the target, per level. */
const OVERPOUR: Record<Difficulty, [number, number]> = {
  easy: [0, 8],
  standard: [5, 25],
  expert: [10, 40],
};

function newRound(difficulty: Difficulty): Round {
  const med = TRAINER_MEDS[Math.floor(Math.random() * TRAINER_MEDS.length)];
  const targets = med?.targets[difficulty] ?? [30];
  const target = targets[Math.floor(Math.random() * targets.length)] ?? 30;
  const [min, max] = OVERPOUR[difficulty];
  const extra = min + Math.floor(Math.random() * (max - min + 1));
  return { medName: med?.name ?? "—", target, pool: target + extra };
}

function fmtTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const LEVELS: Difficulty[] = ["easy", "standard", "expert"];

export function PillTrainer({ token, lang }: { token: string; lang: Lang }) {
  const t = STRINGS[lang];
  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [round, setRound] = useState<Round>(() => newRound("standard"));
  /** Remount key for the 3D scene: a fresh scatter for each attempt. */
  const [sceneKey, setSceneKey] = useState(0);
  const [counted, setCounted] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [result, setResult] = useState<{ correct: boolean; counted: number } | null>(null);
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const startedRef = useRef(false);
  const countedRef = useRef(0);
  const secondsRef = useRef(0);
  const trayRef = useRef<Trainer3DHandle>(null);

  useEffect(() => {
    secondsRef.current = seconds;
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const log = useMutation({
    mutationFn: async (args: { target: number; counted: number; seconds: number }) =>
      await api.logPillSession({ token, ...args }),
    onError: () => {
      // Logging is best-effort: the on-screen result stays authoritative
      // for the trainee even if the network drops.
    },
  });

  function startTimerOnce() {
    if (!startedRef.current) {
      startedRef.current = true;
      setRunning(true);
    }
  }

  function handleCountChange(n: number) {
    countedRef.current = n;
    setCounted(n);
  }

  function resetAttempt() {
    setCounted(0);
    countedRef.current = 0;
    setSeconds(0);
    setRunning(false);
    setResult(null);
    setPouring(false);
    startedRef.current = false;
    setSceneKey((k) => k + 1);
  }

  function pour() {
    if (countedRef.current === 0 || pouring || result) return;
    setRunning(false);
    setPouring(true);
    trayRef.current?.pour();
  }

  function handlePourDone() {
    const finalCount = countedRef.current;
    const correct = finalCount === round.target;
    setPouring(false);
    setResult({ correct, counted: finalCount });
    setRoundsPlayed((r) => r + 1);
    if (correct) {
      setStreak((s) => {
        const next = s + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
    }
    log.mutate({ target: round.target, counted: finalCount, seconds: secondsRef.current });
  }

  function changeDifficulty(d: Difficulty) {
    if (pouring) return;
    setDifficulty(d);
    setRound(newRound(d));
    resetAttempt();
  }

  function nextRound() {
    setRound(newRound(difficulty));
    resetAttempt();
  }

  const diff = result ? result.counted - round.target : 0;
  const levelLabel: Record<Difficulty, string> = {
    easy: t.levelEasy,
    standard: t.levelStandard,
    expert: t.levelExpert,
  };

  return (
    <section aria-label={t.trainerTitle}>
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_10px_36px_-18px_rgba(63,98,18,0.35)]">
        <img src={countingImg} alt="" className="h-28 w-full object-cover object-center" loading="lazy" />
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-extrabold text-[var(--text)]">{t.trainerTitle}</h3>
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--dim)]">
              <span>
                {t.rounds} : <span className="text-[var(--text)]">{roundsPlayed}</span>
              </span>
              <span aria-hidden>·</span>
              <span>
                {t.streak} : <span className="text-[var(--text)]">{streak}</span>
                {bestStreak > 1 ? <span> (max {bestStreak})</span> : null}
              </span>
            </div>
          </div>
          <p className="mt-1 text-sm text-[var(--dim)]">{t.trainerSub}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t.level}>
            <span className="text-sm font-medium text-[var(--dim)]">{t.level} :</span>
            {LEVELS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => changeDifficulty(d)}
                disabled={pouring}
                aria-pressed={difficulty === d}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold disabled:opacity-50 ${
                  difficulty === d
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--border)] text-[var(--text)]"
                }`}
              >
                {levelLabel[d]}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">
                {t.prescription}
              </p>
              <p className="mt-0.5 text-lg font-bold text-[var(--text)]">{round.medName}</p>
              <p className="text-sm text-[var(--dim)]">
                {t.dispense} :{" "}
                <span className="font-bold text-[var(--text)]">
                  {round.target} {t.tablets}
                </span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">
                {t.timer}
              </p>
              <p className="text-lg font-bold tabular-nums text-[var(--text)]">
                {fmtTime(seconds)}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <Trainer3D
              key={sceneKey}
              ref={trayRef}
              pool={round.pool}
              medName={round.medName}
              lang={lang}
              locked={pouring || result !== null}
              onCountChange={handleCountChange}
              onFirstInteract={startTimerOnce}
              onPourDone={handlePourDone}
            />
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-[var(--surface-alt)] px-4 py-3">
            <p className="text-sm font-medium text-[var(--dim)]">{t.counted}</p>
            <p className="text-3xl font-extrabold tabular-nums text-[var(--text)]">
              {counted}
              <span className="ml-1 text-base font-semibold text-[var(--dim)]">
                / {round.target}
              </span>
            </p>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">{t.dragHint}</p>

          {result ? (
            <div
              role="status"
              className={`mt-4 rounded-xl px-4 py-3 ${
                result.correct ? "bg-[var(--accent-soft)]" : "bg-[var(--danger-soft)]"
              }`}
            >
              <p
                className={`text-base font-bold ${
                  result.correct ? "text-[var(--accent-strong)]" : "text-[var(--danger)]"
                }`}
              >
                {result.correct
                  ? t.exactCount
                  : diff > 0
                    ? `${t.overCount} (+${diff})`
                    : `${t.underCount} (${diff})`}
              </p>
              <p className="mt-0.5 text-sm text-[var(--text)]">
                {t.targetWas} {round.target} · {t.youCounted} {result.counted}{" "}
                {t.tablets} · {fmtTime(seconds)}
              </p>
              <button
                type="button"
                onClick={nextRound}
                className="mt-3 rounded-xl bg-[var(--accent)] px-4 py-2.5 font-bold text-white"
              >
                {t.newPrescription}
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={resetAttempt}
                disabled={pouring}
                className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold text-[var(--text)] disabled:opacity-50"
              >
                {t.restart}
              </button>
              <button
                type="button"
                onClick={pour}
                disabled={counted === 0 || pouring}
                className="ml-auto rounded-xl bg-[var(--accent)] px-5 py-2.5 font-bold text-white disabled:opacity-50"
              >
                {pouring ? t.pouring : t.pourToVial}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
