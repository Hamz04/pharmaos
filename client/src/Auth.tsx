import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import type { Lang } from "./content";
import { STRINGS } from "./strings";
import heroImg from "./assets/hero-counter.webp";

const FIELDS = actionFields<typeof Actions>();
export type Session = ApiResponse<typeof api, "login">;

export function AuthScreen({
  lang,
  onLang,
  onAuthed,
}: {
  lang: Lang;
  onLang: () => void;
  onAuthed: (s: Session) => void;
}) {
  const t = STRINGS[lang];
  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "verify">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"owner" | "assistant">("assistant");
  const [pharmacyName, setPharmacyName] = useState("");
  const [city, setCity] = useState("");
  const [pharmacyId, setPharmacyId] = useState<number | "">("");
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  // Password-reset flow state.
  const [resetStep, setResetStep] = useState<"request" | "reset">("request");
  const [resetCode, setResetCode] = useState<string | null>(null);
  const [enteredResetCode, setEnteredResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  // Post-signup email-verification state.
  const [pendingSession, setPendingSession] = useState<Session | null>(null);
  const [issuedVerifyCode, setIssuedVerifyCode] = useState<string | null>(null);
  const [enteredVerifyCode, setEnteredVerifyCode] = useState("");

  const pharmacies = useQuery({
    queryKey: ["pharmacies"],
    queryFn: () => api.listPharmacies({}),
    enabled: mode === "signup" && role === "assistant",
  });

  const login = useMutation({
    mutationFn: async () => await api.login({ email, password }),
    onSuccess: (data) => onAuthed(data),
    onError: (err) => setFormError(err.message),
  });

  const signup = useMutation({
    mutationFn: async () =>
      await api.signup({
        name,
        email,
        password,
        role,
        ...(role === "owner"
          ? { pharmacyName, city }
          : { pharmacyId: typeof pharmacyId === "number" ? pharmacyId : undefined }),
      }),
    onSuccess: (data) => {
      if (data.verificationCode) {
        // Email verification step before entering the app.
        setPendingSession(data);
        setIssuedVerifyCode(data.verificationCode);
        setMode("verify");
      } else {
        onAuthed(data);
      }
    },
    onError: (err) => setFormError(err.message),
  });

  const verifyEmail = useMutation({
    mutationFn: async () =>
      await api.verifyEmail({
        token: pendingSession?.token ?? "",
        code: enteredVerifyCode,
      }),
    onSuccess: () => {
      if (pendingSession) {
        onAuthed({
          ...pendingSession,
          user: { ...pendingSession.user, emailVerified: true },
        });
      }
    },
    onError: (err) => setFormError(err.message),
  });

  const requestReset = useMutation({
    mutationFn: async () => await api.requestPasswordReset({ email }),
    onSuccess: (data) => {
      setResetCode(data.code ?? null);
      setResetStep("reset");
    },
    onError: (err) => setFormError(err.message),
  });

  const doReset = useMutation({
    mutationFn: async () =>
      await api.resetPassword({
        email,
        code: enteredResetCode,
        newPassword,
      }),
    onSuccess: () => {
      setMode("login");
      setResetStep("request");
      setResetCode(null);
      setEnteredResetCode("");
      setNewPassword("");
      setPassword("");
      setNotice(t.resetDone);
    },
    onError: (err) => setFormError(err.message),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setNotice(null);
    if (mode === "verify") {
      if (!enteredVerifyCode.trim()) {
        setFormError(t.fillAll);
        return;
      }
      verifyEmail.mutate();
      return;
    }
    if (mode === "forgot") {
      if (!email.trim()) {
        setFormError(t.fillAll);
        return;
      }
      if (resetStep === "request") {
        requestReset.mutate();
      } else {
        if (!enteredResetCode.trim() || !newPassword) {
          setFormError(t.fillAll);
          return;
        }
        doReset.mutate();
      }
      return;
    }
    if (mode === "login") {
      if (!email.trim() || !password) {
        setFormError(t.fillAll);
        return;
      }
      login.mutate();
      return;
    }
    if (!name.trim() || !email.trim() || !password) {
      setFormError(t.fillAll);
      return;
    }
    if (role === "owner" && !pharmacyName.trim()) {
      setFormError(t.pharmacyNameError);
      return;
    }
    if (role === "assistant" && typeof pharmacyId !== "number") {
      setFormError(t.pickPharmacyError);
      return;
    }
    signup.mutate();
  }

  const busy =
    login.isPending ||
    signup.isPending ||
    verifyEmail.isPending ||
    requestReset.isPending ||
    doReset.isPending;

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-10">
      <div className="flex items-start justify-between pt-8">
        <div>
          <p className="text-3xl font-extrabold tracking-tight text-[var(--text)]">
            Pharma<span className="text-[var(--accent)]">OS</span>
          </p>
          <p className="mt-1 text-sm text-[var(--dim)]">{t.tagline}</p>
          <p className="mt-0.5 text-xs text-[var(--dim)]">Montréal · Québec</p>
        </div>
        <button
          type="button"
          onClick={onLang}
          aria-label="Changer de langue / Switch language"
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-sm font-semibold text-[var(--text)]"
        >
          {t.langName}
        </button>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--border)]">
        <img src={heroImg} alt="" className="h-44 w-full object-cover object-[50%_22%]" />
      </div>

      {(mode === "login" || mode === "signup") && (
        <div
          className="mt-6 grid grid-cols-2 rounded-xl bg-[var(--surface-alt)] p-1"
          role="tablist"
          aria-label={mode}
        >
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setFormError(null);
                setNotice(null);
              }}
              className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                mode === m
                  ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                  : "text-[var(--dim)]"
              }`}
            >
              {m === "login" ? t.login : t.signup}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={submit}
        className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        {mode === "verify" && (
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">{t.verifyTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.verifySub}</p>
            {issuedVerifyCode && (
              <p className="mt-3 rounded-xl bg-[var(--accent-soft)] px-4 py-3 text-center">
                <span className="block text-xs font-semibold text-[var(--dim)]">{t.yourVerifyCode}</span>
                <span className="mt-0.5 block text-2xl font-extrabold tracking-[0.3em] text-[var(--accent-strong)]">
                  {issuedVerifyCode}
                </span>
              </p>
            )}
            <label className="mt-4 block text-sm font-medium text-[var(--text)]" htmlFor="verify-code">
              {t.verifyCodeLabel}
            </label>
            <input
              id="verify-code"
              {...FIELDS.verifyEmail.code}
              value={enteredVerifyCode}
              onChange={(e) => setEnteredVerifyCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-center text-lg tracking-[0.3em] text-[var(--text)]"
            />
            {formError && (
              <p role="alert" className="mt-3 rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="mt-5 w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-base font-bold text-white disabled:opacity-60"
            >
              {busy ? t.saving : t.verifyBtn}
            </button>
            <button
              type="button"
              onClick={() => pendingSession && onAuthed(pendingSession)}
              className="mt-2 w-full rounded-xl px-4 py-2 text-sm font-semibold text-[var(--dim)]"
            >
              {t.skipForNow}
            </button>
          </div>
        )}

        {mode === "forgot" && (
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">{t.forgotTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.forgotSub}</p>
            <label className="mt-4 block text-sm font-medium text-[var(--text)]" htmlFor="reset-email">
              {t.email}
            </label>
            <input
              id="reset-email"
              {...FIELDS.requestPasswordReset.email}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
            />
            {resetStep === "reset" && (
              <>
                {resetCode && (
                  <p className="mt-3 rounded-xl bg-[var(--accent-soft)] px-4 py-3 text-center">
                    <span className="block text-xs font-semibold text-[var(--dim)]">{t.yourResetCode}</span>
                    <span className="mt-0.5 block text-2xl font-extrabold tracking-[0.3em] text-[var(--accent-strong)]">
                      {resetCode}
                    </span>
                    <span className="mt-1 block text-xs text-[var(--dim)]">{t.codeExpires30}</span>
                  </p>
                )}
                <label className="mt-4 block text-sm font-medium text-[var(--text)]" htmlFor="reset-code">
                  {t.resetCodeLabel}
                </label>
                <input
                  id="reset-code"
                  {...FIELDS.resetPassword.code}
                  value={enteredResetCode}
                  onChange={(e) => setEnteredResetCode(e.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-center text-lg tracking-[0.3em] text-[var(--text)]"
                />
                <label className="mt-4 block text-sm font-medium text-[var(--text)]" htmlFor="reset-newpw">
                  {t.newPassword}
                </label>
                <input
                  id="reset-newpw"
                  {...FIELDS.resetPassword.newPassword}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
                />
                <p className="mt-1 text-xs text-[var(--dim)]">{t.passwordHint}</p>
              </>
            )}
            {formError && (
              <p role="alert" className="mt-3 rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="mt-5 w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-base font-bold text-white disabled:opacity-60"
            >
              {busy ? t.saving : resetStep === "request" ? t.resetRequestBtn : t.resetBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setFormError(null);
              }}
              className="mt-2 w-full rounded-xl px-4 py-2 text-sm font-semibold text-[var(--dim)]"
            >
              ← {t.backToLogin}
            </button>
          </div>
        )}

        {(mode === "login" || mode === "signup") && (
          <>
        {mode === "signup" && (
          <>
            <label className="block text-sm font-medium text-[var(--text)]" htmlFor="auth-name">
              {t.fullName}
            </label>
            <input
              id="auth-name"
              {...FIELDS.signup.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
            />

            <fieldset className="mt-4">
              <legend className="text-sm font-medium text-[var(--text)]">{t.iAm}</legend>
              <div className="mt-2 grid gap-2">
                {(
                  [
                    { value: "assistant", label: t.roleAssistant },
                    { value: "owner", label: t.roleOwner },
                  ] as const
                ).map((r) => (
                  <label
                    key={r.value}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                      role === r.value
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--text)]"
                        : "border-[var(--border)] text-[var(--dim)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={role === r.value}
                      onChange={() => setRole(r.value)}
                      className="accent-[var(--accent)]"
                    />
                    {r.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {role === "owner" ? (
              <>
                <label className="mt-4 block text-sm font-medium text-[var(--text)]" htmlFor="auth-pharm">
                  {t.pharmacyName}
                </label>
                <input
                  id="auth-pharm"
                  {...FIELDS.signup.pharmacyName}
                  value={pharmacyName}
                  onChange={(e) => setPharmacyName(e.target.value)}
                  autoComplete="organization"
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
                />
                <label className="mt-4 block text-sm font-medium text-[var(--text)]" htmlFor="auth-city">
                  {t.city}
                </label>
                <input
                  id="auth-city"
                  {...FIELDS.signup.city}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
                />
              </>
            ) : (
              <>
                <label className="mt-4 block text-sm font-medium text-[var(--text)]" htmlFor="auth-pharmacy-pick">
                  {t.yourPharmacy}
                </label>
                {pharmacies.isPending ? (
                  <p className="mt-1 text-sm text-[var(--dim)]">{t.loading}</p>
                ) : (pharmacies.data?.pharmacies.length ?? 0) === 0 ? (
                  <p className="mt-1 rounded-lg bg-[var(--warn-soft)] px-3 py-2 text-sm text-[var(--text)]">
                    {t.noPharmacies}
                  </p>
                ) : (
                  <select
                    id="auth-pharmacy-pick"
                    value={pharmacyId}
                    onChange={(e) =>
                      setPharmacyId(e.target.value ? Number(e.target.value) : "")
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
                  >
                    <option value="">{t.pickPharmacy}</option>
                    {pharmacies.data?.pharmacies.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.city ? ` — ${p.city}` : ""}
                      </option>
                    ))}
                  </select>
                )}
              </>
            )}
          </>
        )}

        <label
          className={`block text-sm font-medium text-[var(--text)] ${mode === "signup" ? "mt-4" : ""}`}
          htmlFor="auth-email"
        >
          {t.email}
        </label>
        <input
          id="auth-email"
          {...FIELDS.login.email}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)]"
        />

        <label className="mt-4 block text-sm font-medium text-[var(--text)]" htmlFor="auth-password">
          {t.password}
        </label>
        <div className="relative mt-1">
          <input
            id="auth-password"
            {...FIELDS.signup.password}
            type={showPw ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 pr-20 text-[var(--text)]"
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            aria-label={showPw ? t.hidePassword : t.showPassword}
            aria-pressed={showPw}
            className="absolute inset-y-0 right-1 my-auto rounded-md px-2 text-xs font-semibold text-[var(--accent-strong)]"
          >
            {showPw ? t.hideShort : t.showShort}
          </button>
        </div>
        {mode === "signup" && (
          <p className="mt-1 text-xs text-[var(--dim)]">{t.passwordHint}</p>
        )}

        {formError && (
          <p role="alert" className="mt-3 rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
            {formError}
          </p>
        )}

        {notice && (
          <p role="status" className="mt-3 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm font-semibold text-[var(--accent-strong)]">
            ✓ {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-5 w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-base font-bold text-white disabled:opacity-60"
        >
          {busy ? t.saving : mode === "login" ? t.loginBtn : t.signupBtn}
        </button>

        {mode === "login" && (
          <button
            type="button"
            onClick={() => {
              setMode("forgot");
              setResetStep("request");
              setFormError(null);
              setNotice(null);
            }}
            className="mt-2 w-full rounded-xl px-4 py-2 text-sm font-semibold text-[var(--accent-strong)]"
          >
            {t.forgotPassword}
          </button>
        )}
          </>
        )}
      </form>
    </div>
  );
}
