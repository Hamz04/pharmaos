import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import { AuthScreen, type Session } from "./Auth";
import { AssistantHome, ModuleReader, QuizRunner } from "./Assistant";
import { OwnerDashboard } from "./Owner";
import { VideoLibrary } from "./Videos";
import { CapsuleExplorer } from "./Capsules";
import { AiHelper } from "./Helper";
import { EngineeringLog } from "./EngLog";
import type { Lang, Module } from "./content";
import { STRINGS } from "./strings";

const TOKEN_KEY = "pharmaos-token";
const LANG_KEY = "pharmaos-lang";

const FIELDS = actionFields<typeof Actions>();

/** Banner shown while the account's email is unverified: in-app code flow. */
function VerifyBanner({
  token,
  lang,
  onVerified,
}: {
  token: string;
  lang: Lang;
  onVerified: () => void;
}) {
  const t = STRINGS[lang];
  const [code, setCode] = useState<string | null>(null);
  const [entered, setEntered] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const resend = useMutation({
    mutationFn: async () => await api.resendVerificationCode({ token }),
    onSuccess: (data) => {
      setCode(data.code);
      setError(null);
    },
    onError: (err) => setError(err.message),
  });

  const verify = useMutation({
    mutationFn: async () => await api.verifyEmail({ token, code: entered }),
    onSuccess: () => {
      setDone(true);
      onVerified();
    },
    onError: (err) => setError(err.message),
  });

  if (done) {
    return (
      <div className="border-b border-[var(--border)] bg-[var(--accent-soft)]">
        <p role="status" className="mx-auto w-full max-w-3xl px-4 py-2.5 text-sm font-semibold text-[var(--accent-strong)]">
          ✓ {t.verifiedOk}
        </p>
      </div>
    );
  }

  return (
    <div className="border-b border-[var(--border)] bg-[var(--warn-soft)]">
      <div className="mx-auto w-full max-w-3xl px-4 py-3">
        <p className="text-sm font-bold text-[var(--text)]">{t.emailNotVerified}</p>
        <p className="mt-0.5 text-sm text-[var(--dim)]">{t.verifyBannerText}</p>
        {code && (
          <p className="mt-2 rounded-lg bg-[var(--surface)] px-3 py-2 text-center text-sm text-[var(--dim)]">
            {t.yourVerifyCode} :{" "}
            <span className="text-lg font-extrabold tracking-[0.3em] text-[var(--accent-strong)]">{code}</span>
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="banner-verify-code">
            {t.verifyCodeLabel}
          </label>
          <input
            id="banner-verify-code"
            {...FIELDS.verifyEmail.code}
            value={entered}
            onChange={(e) => setEntered(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            className="w-36 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-center tracking-[0.2em] text-[var(--text)]"
          />
          <button
            type="button"
            disabled={verify.isPending || !entered.trim()}
            onClick={() => {
              setError(null);
              verify.mutate();
            }}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
          >
            {t.verifyBtn}
          </button>
          <button
            type="button"
            disabled={resend.isPending}
            onClick={() => resend.mutate()}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text)] disabled:opacity-60"
          >
            {t.resendCode}
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-[var(--danger)]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

type View =
  | { kind: "home" }
  | { kind: "module"; module: Module }
  | { kind: "quiz"; module: Module };

export function App() {
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<Lang>(() =>
    typeof window !== "undefined" && window.localStorage.getItem(LANG_KEY) === "en"
      ? "en"
      : "fr",
  );
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_KEY) : null,
  );
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<View>({ kind: "home" });
  const [tab, setTab] = useState<"main" | "videos" | "capsules" | "helper" | "log">("main");

  const t = STRINGS[lang];

  const me = useQuery({
    queryKey: ["me", token],
    queryFn: () => api.me({ token: token ?? "" }),
    enabled: !!token && !session,
  });

  useEffect(() => {
    if (me.data && token) {
      if (me.data.user && me.data.pharmacy) {
        setSession({
          token,
          user: me.data.user,
          pharmacy: me.data.pharmacy,
        });
      } else {
        window.localStorage.removeItem(TOKEN_KEY);
        setToken(null);
      }
    }
  }, [me.data, token]);

  // If the session check itself fails (network/server), drop the stored
  // token so the user lands on a clean login instead of a stuck spinner.
  useEffect(() => {
    if (me.isError && token) {
      window.localStorage.removeItem(TOKEN_KEY);
      setToken(null);
    }
  }, [me.isError, token]);

  const logout = useMutation({
    mutationFn: async () => await api.logout({ token: token ?? "" }),
    onSettled: () => {
      window.localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setSession(null);
      setView({ kind: "home" });
      setTab("main");
      void queryClient.clear();
    },
  });

  function handleAuthed(s: Session) {
    window.localStorage.setItem(TOKEN_KEY, s.token);
    setToken(s.token);
    setSession(s);
    setView({ kind: "home" });
    setTab("main");
  }

  function toggleLang() {
    setLang((prev) => {
      const next = prev === "fr" ? "en" : "fr";
      window.localStorage.setItem(LANG_KEY, next);
      return next;
    });
  }

  if (!session) {
    // While a stored token is being validated, show the auth screen only
    // after validation settles (avoids flashing the login form).
    if (token && me.isPending) {
      return (
        <div className="min-h-screen bg-[var(--bg)]">
          <SafeAreaTopScrim backgroundColor="var(--bg)" />
          <p className="px-4 py-16 text-center text-sm text-[var(--dim)]">{t.loading}</p>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[var(--bg)]">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <AuthScreen lang={lang} onLang={toggleLang} onAuthed={handleAuthed} />
      </div>
    );
  }

  const isOwner = session.user.role === "owner";

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <header className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)] pt-safe shadow-[0_10px_30px_-22px_rgba(30,43,16,0.45)]">
        <div className="mx-auto flex w-full max-w-3xl items-start justify-between gap-2 px-4 py-2.5">
          <div className="min-w-0">
            <p className="text-base font-extrabold tracking-tight text-[var(--text)]">
              Pharma<span className="text-[var(--accent)]">OS</span>
            </p>
            <p className="mt-0.5 flex items-center gap-2">
              <span className="min-w-0 truncate text-sm font-semibold text-[var(--text)]">
                {session.user.name}
              </span>
              <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold leading-tight text-[var(--accent-strong)]">
                {isOwner ? t.roleOwner : t.roleAssistant}
              </span>
            </p>
            <p className="truncate text-xs text-[var(--dim)]">
              {session.pharmacy.name}
              {session.pharmacy.city ? ` · ${session.pharmacy.city}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Changer de langue / Switch language"
              className="rounded-full border border-[var(--border)] px-3 py-1 text-sm font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-alt)]"
            >
              {t.langName}
            </button>
            <button
              type="button"
              onClick={() => logout.mutate()}
              className="rounded-full border border-[var(--border)] px-3 py-1 text-sm font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-alt)]"
            >
              {t.logout}
            </button>
          </div>
        </div>
      <nav
        aria-label="PharmaOS"
        className="border-t border-[var(--border)]"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-wrap gap-2 px-4 py-2">
          {(
            [
              { id: "main", label: isOwner ? t.navTeam : t.navTraining },
              { id: "capsules", label: t.navCapsules },
              { id: "videos", label: t.navVideos },
              { id: "helper", label: t.navHelper },
              { id: "log", label: t.navLog },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={tab === item.id}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-all ${
                tab === item.id
                  ? "bg-[var(--accent)] text-white shadow-[0_8px_20px_-8px_rgba(63,98,18,0.7)]"
                  : "text-[var(--dim)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>
      </header>

      {!session.user.emailVerified && (
        <VerifyBanner
          token={session.token}
          lang={lang}
          onVerified={() =>
            setSession((prev) =>
              prev
                ? { ...prev, user: { ...prev.user, emailVerified: true } }
                : prev,
            )
          }
        />
      )}

      <main className="mx-auto w-full max-w-3xl px-4 py-6 pb-12 sm:py-8">
        {tab === "videos" ? (
          <VideoLibrary token={session.token} lang={lang} isOwner={isOwner} />
        ) : tab === "capsules" ? (
          <CapsuleExplorer lang={lang} />
        ) : tab === "helper" ? (
          <AiHelper token={session.token} lang={lang} />
        ) : tab === "log" ? (
          <EngineeringLog lang={lang} />
        ) : isOwner ? (
          <OwnerDashboard
            token={session.token}
            lang={lang}
            pharmacyName={session.pharmacy.name}
          />
        ) : view.kind === "module" ? (
          <ModuleReader
            token={session.token}
            lang={lang}
            module={view.module}
            onBack={() => setView({ kind: "home" })}
            onQuiz={(m) => setView({ kind: "quiz", module: m })}
          />
        ) : view.kind === "quiz" ? (
          <QuizRunner
            token={session.token}
            lang={lang}
            module={view.module}
            onBack={() => setView({ kind: "home" })}
          />
        ) : (
          <AssistantHome
            token={session.token}
            lang={lang}
            name={session.user.name}
            onOpenModule={(m) => setView({ kind: "module", module: m })}
            onOpenQuiz={(m) => setView({ kind: "quiz", module: m })}
          />
        )}
      </main>
    </div>
  );
}
