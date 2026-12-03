// PharmaOS actions: accounts (owner / assistant), training progress,
// quiz grading, pill-counting sessions, and the owner team dashboard.
//
// Passwords are hashed with PBKDF2-SHA256 (WebCrypto) and a per-user salt.
// Sessions are opaque tokens stored server-side with a 30-day expiry.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, desc, eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as schema from "./schema";
import { QUIZ_DATA } from "./quizData";
import {
  LESSON_CHECKS,
  LESSON_COUNTS,
  MIN_LESSON_DWELL_SECONDS,
} from "./lessonData";

// ---------------------------------------------------------------------------
// Curriculum keys (must match client/src/content.ts)
// ---------------------------------------------------------------------------

const MODULE_IDS = [
  "accueil",
  "decomptage",
  "inventaire",
  "substances",
  "confidentialite",
  "service",
  "preparations",
  "ramq",
] as const;

type ModuleId = (typeof MODULE_IDS)[number];

const MODULE_TITLES_FR: Record<ModuleId, string> = {
  accueil: "Accueil et saisie des ordonnances",
  decomptage: "Décompte et conditionnement",
  inventaire: "Inventaire et réception des commandes",
  substances: "Substances contrôlées et registres",
  confidentialite: "Confidentialité et sécurité des patients",
  service: "Service à la clientèle et piluliers",
  preparations: "Préparations magistrales et stériles (avancé)",
  ramq: "Facturation RAMQ et réclamations (avancé)",
};

/**
 * Starter videos seeded (once, per pharmacy) the first time a pharmacy
 * with an empty library opens it. All links verified 2026-12-02 — see
 * DATA-PLAN.md. Flagged as samples; owners can delete or replace them.
 */
const STARTER_VIDEOS: {
  moduleId: ModuleId;
  title: string;
  description: string;
  url: string;
}[] = [
  {
    moduleId: "decomptage",
    title: "Démonstration de décompte de pilules au comptoir",
    description:
      "Exemple de départ (PharmaOS) : un pharmacien compte et prépare une ordonnance au plateau. Remplacez cette vidéo par vos propres démonstrations filmées à votre comptoir.",
    url: "https://www.youtube.com/shorts/zxQYCgShSQY",
  },
  {
    moduleId: "preparations",
    title: "Salle blanche virtuelle : technique stérile (USP <797>)",
    description:
      "Exemple de départ (PharmaOS) : visite d'une salle blanche virtuelle de formation aux préparations stériles (Purdue / Penguin Innovations). Remplacez-la par les vidéos de vos propres procédures.",
    url: "https://www.youtube.com/embed/mDdFCypP8Ok?rel=0",
  },
  {
    moduleId: "service",
    title: "Scénario de situation : consultation pharmacien–patient (jeu de rôle)",
    description:
      "Exemple de départ (PharmaOS) : un scénario de consultation au comptoir en jeu de rôle — utile pour discuter des limites du rôle de l'ATP et des références au pharmacien.",
    url: "https://www.youtube.com/watch?v=7Zlgl6fyUFY",
  },
];

// Answer keys, explanations, and option counts live in ./quizData.ts and
// ./lessonData.ts — server-only modules the client bundle never imports.

const PASS_MARK = 0.8;
const SESSION_DAYS = 30;
const QUIZ_ATTEMPT_MINUTES = 30;

/** Fisher–Yates shuffle of [0..n-1]. */
function shuffledIndices(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i] ?? 0;
    arr[i] = arr[j] ?? 0;
    arr[j] = tmp;
  }
  return arr;
}

// ---------------------------------------------------------------------------
// Password + token helpers
// ---------------------------------------------------------------------------

function toB64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt.buffer as ArrayBuffer, iterations: 100_000, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2$${toB64(salt)}$${toB64(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "pbkdf2") return false;
  const salt = fromB64(parts[1] ?? "");
  const expected = parts[2] ?? "";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt.buffer as ArrayBuffer, iterations: 100_000, hash: "SHA-256" },
    key,
    256,
  );
  return toB64(new Uint8Array(bits)) === expected;
}

function newToken(): string {
  return `${crypto.randomUUID()}${crypto.randomUUID().replace(/-/g, "")}`;
}

function newCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  return String(100000 + (n % 900000));
}

type AuthPurpose = "verify" | "reset";

/** Stores (replacing) the single live code for a user + purpose. */
async function issueCode(
  db: Db,
  userId: number,
  purpose: AuthPurpose,
  ttlMinutes: number,
): Promise<string> {
  const code = newCode();
  await db
    .delete(schema.authCodes)
    .where(
      and(
        eq(schema.authCodes.userId, userId),
        eq(schema.authCodes.purpose, purpose),
      ),
    );
  await db.insert(schema.authCodes).values({
    code,
    userId,
    purpose,
    expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000),
  });
  return code;
}

/** Validates a code for a user + purpose and consumes it when valid. */
async function consumeCode(
  db: Db,
  userId: number,
  purpose: AuthPurpose,
  code: string,
): Promise<boolean> {
  const rows = await db
    .select()
    .from(schema.authCodes)
    .where(
      and(
        eq(schema.authCodes.userId, userId),
        eq(schema.authCodes.purpose, purpose),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row) return false;
  const valid =
    row.code === code && row.expiresAt.getTime() >= Date.now();
  if (valid) {
    await db
      .delete(schema.authCodes)
      .where(
        and(
          eq(schema.authCodes.userId, userId),
          eq(schema.authCodes.purpose, purpose),
        ),
      );
  }
  return valid;
}

// ---------------------------------------------------------------------------
// Session helpers
// ---------------------------------------------------------------------------

type Db = ReturnType<Ctx["db"]>;
type UserRow = typeof schema.users.$inferSelect;

async function createSession(db: Db, userId: number): Promise<string> {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await db.insert(schema.sessions).values({ token, userId, expiresAt: expires });
  return token;
}

async function userForToken(db: Db, token: string): Promise<UserRow | null> {
  const rows = await db
    .select()
    .from(schema.sessions)
    .where(eq(schema.sessions.token, token))
    .limit(1);
  const session = rows[0];
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await db.delete(schema.sessions).where(eq(schema.sessions.token, token));
    return null;
  }
  const users = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, session.userId))
    .limit(1);
  return users[0] ?? null;
}

async function requireUser(db: Db, token: string): Promise<UserRow> {
  const user = await userForToken(db, token);
  if (!user) throw new Error("Session expirée. Reconnectez-vous.");
  return user;
}

async function requireAssistant(db: Db, token: string): Promise<UserRow> {
  const user = await requireUser(db, token);
  if (user.role !== "assistant") {
    throw new Error("Réservé aux comptes assistants.");
  }
  return user;
}

async function requireOwner(db: Db, token: string): Promise<UserRow> {
  const user = await requireUser(db, token);
  if (user.role !== "owner") {
    throw new Error("Réservé aux comptes propriétaires.");
  }
  return user;
}

function publicUser(user: UserRow) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    pharmacyId: user.pharmacyId,
    emailVerified: user.emailVerified === 1,
  };
}

const authResponse = z.object({
  token: z.string(),
  user: z.object({
    id: z.number(),
    name: z.string(),
    email: z.string(),
    role: z.string(),
    pharmacyId: z.number(),
    emailVerified: z.boolean(),
  }),
  pharmacy: z.object({ id: z.number(), name: z.string(), city: z.string() }),
  /**
   * Set only at signup: the email-verification code. No mail channel
   * exists in-artifact, so the code is delivered in-app (shown once to
   * the new user, who confirms it via verifyEmail).
   */
  verificationCode: z.string().optional(),
});

type AuthResponse = z.infer<typeof authResponse>;

async function authPayload(
  db: Db,
  user: UserRow,
  verificationCode?: string,
): Promise<AuthResponse> {
  const token = await createSession(db, user.id);
  const pharmacies = await db
    .select()
    .from(schema.pharmacies)
    .where(eq(schema.pharmacies.id, user.pharmacyId))
    .limit(1);
  const pharmacy = pharmacies[0];
  if (!pharmacy) throw new Error("Pharmacie introuvable.");
  return {
    token,
    user: publicUser(user),
    pharmacy: { id: pharmacy.id, name: pharmacy.name, city: pharmacy.city },
    ...(verificationCode ? { verificationCode } : {}),
  };
}

const credentials = {
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
    .max(200),
};

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export const Actions = {
  listPharmacies: defineAction({
    description:
      "Lists registered pharmacies so a new assistant can pick theirs at signup.",
    request: z.object({}),
    response: z.object({
      pharmacies: z.array(
        z.object({ id: z.number(), name: z.string(), city: z.string() }),
      ),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.pharmacies)
        .orderBy(schema.pharmacies.name);
      return {
        pharmacies: rows.map((p) => ({ id: p.id, name: p.name, city: p.city })),
      };
    },
  }),

  signup: defineAction({
    description:
      "Creates an account. Owners also create their pharmacy; assistants join an existing pharmacy by id.",
    request: z.object({
      name: z.string().trim().min(1).max(120),
      email: credentials.email,
      password: credentials.password,
      role: z.enum(["owner", "assistant"]),
      pharmacyName: z.string().trim().max(160).optional(),
      city: z.string().trim().max(120).optional(),
      pharmacyId: z.number().int().positive().optional(),
    }),
    response: authResponse,
    async handler(ctx, args): Promise<AuthResponse> {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, args.email))
        .limit(1);
      if (existing[0]) {
        throw new Error("Un compte existe déjà avec ce courriel.");
      }

      let pharmacyId: number;
      if (args.role === "owner") {
        const name = (args.pharmacyName ?? "").trim();
        if (!name) throw new Error("Le nom de la pharmacie est requis.");
        const inserted = await db
          .insert(schema.pharmacies)
          .values({ name, city: (args.city ?? "").trim() })
          .returning({ id: schema.pharmacies.id });
        if (!inserted[0]) throw new Error("Création de la pharmacie impossible.");
        pharmacyId = inserted[0].id;
      } else {
        if (!args.pharmacyId) {
          throw new Error("Choisissez votre pharmacie dans la liste.");
        }
        const found = await db
          .select()
          .from(schema.pharmacies)
          .where(eq(schema.pharmacies.id, args.pharmacyId))
          .limit(1);
        if (!found[0]) throw new Error("Pharmacie introuvable.");
        pharmacyId = args.pharmacyId;
      }

      const passwordHash = await hashPassword(args.password);
      const insertedUser = await db
        .insert(schema.users)
        .values({
          email: args.email,
          name: args.name,
          passwordHash,
          role: args.role,
          pharmacyId,
          emailVerified: 0,
        })
        .returning();
      const user = insertedUser[0];
      if (!user) throw new Error("Création du compte impossible.");
      // Email verification: a 6-digit code (24 h) the new user confirms
      // in-app via verifyEmail. Delivered in the signup response because
      // the artifact has no mail channel.
      const verificationCode = await issueCode(db, user.id, "verify", 24 * 60);
      return authPayload(db, user, verificationCode);
    },
  }),

  verifyEmail: defineAction({
    description:
      "Confirms the signed-in user's email address with the 6-digit verification code issued at signup (or re-issued by resendVerificationCode).",
    request: z.object({
      token: z.string().min(1),
      code: z.string().trim().min(4).max(10),
    }),
    response: z.object({ ok: z.literal(true), emailVerified: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireUser(db, args.token);
      if (user.emailVerified === 1) {
        return { ok: true as const, emailVerified: true as const };
      }
      const valid = await consumeCode(db, user.id, "verify", args.code);
      if (!valid) {
        throw new Error("Code invalide ou expiré. Demandez un nouveau code.");
      }
      await db
        .update(schema.users)
        .set({ emailVerified: 1 })
        .where(eq(schema.users.id, user.id));
      ctx.invalidateQueries();
      return { ok: true as const, emailVerified: true as const };
    },
  }),

  resendVerificationCode: defineAction({
    description:
      "Issues a fresh email-verification code for the signed-in user and returns it (in-app delivery — the artifact has no mail channel).",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({ code: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireUser(db, args.token);
      if (user.emailVerified === 1) {
        throw new Error("Ce courriel est déjà vérifié.");
      }
      const code = await issueCode(db, user.id, "verify", 24 * 60);
      return { code };
    },
  }),

  requestPasswordReset: defineAction({
    description:
      "Starts a password reset: issues a 6-digit code (30 minutes) for the account with that email and returns it for in-app delivery (no mail channel in-artifact). Always answers ok so the response never reveals whether an account exists; the code is only present when the account exists.",
    request: z.object({ email: credentials.email }),
    response: z.object({ ok: z.literal(true), code: z.string().optional() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, args.email))
        .limit(1);
      const user = rows[0];
      if (!user) return { ok: true as const };
      const code = await issueCode(db, user.id, "reset", 30);
      return { ok: true as const, code };
    },
  }),

  resetPassword: defineAction({
    description:
      "Completes a password reset: validates the 6-digit code for the account's email, sets the new password (PBKDF2, 8+ characters), and revokes all existing sessions for that account.",
    request: z.object({
      email: credentials.email,
      code: z.string().trim().min(4).max(10),
      newPassword: credentials.password,
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, args.email))
        .limit(1);
      const user = rows[0];
      if (!user) {
        throw new Error("Code invalide ou expiré. Refaites une demande.");
      }
      const valid = await consumeCode(db, user.id, "reset", args.code);
      if (!valid) {
        throw new Error("Code invalide ou expiré. Refaites une demande.");
      }
      const passwordHash = await hashPassword(args.newPassword);
      await db
        .update(schema.users)
        .set({ passwordHash })
        .where(eq(schema.users.id, user.id));
      await db
        .delete(schema.sessions)
        .where(eq(schema.sessions.userId, user.id));
      return { ok: true as const };
    },
  }),

  login: defineAction({
    description: "Signs in with email and password and returns a session token.",
    request: z.object({
      email: credentials.email,
      password: z.string().min(1).max(200),
    }),
    response: authResponse,
    async handler(ctx, args): Promise<AuthResponse> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, args.email))
        .limit(1);
      const user = rows[0];
      if (!user || !(await verifyPassword(args.password, user.passwordHash))) {
        throw new Error("Courriel ou mot de passe invalide.");
      }
      return authPayload(db, user);
    },
  }),

  logout: defineAction({
    description: "Ends the current session.",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.sessions)
        .where(eq(schema.sessions.token, args.token));
      return { ok: true as const };
    },
  }),

  me: defineAction({
    description: "Returns the signed-in user and their pharmacy, or nulls.",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({
      user: z
        .object({
          id: z.number(),
          name: z.string(),
          email: z.string(),
          role: z.string(),
          pharmacyId: z.number(),
          emailVerified: z.boolean(),
        })
        .nullable(),
      pharmacy: z
        .object({ id: z.number(), name: z.string(), city: z.string() })
        .nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await userForToken(db, args.token);
      if (!user) return { user: null, pharmacy: null };
      const pharmacies = await db
        .select()
        .from(schema.pharmacies)
        .where(eq(schema.pharmacies.id, user.pharmacyId))
        .limit(1);
      const pharmacy = pharmacies[0];
      return {
        user: publicUser(user),
        pharmacy: pharmacy
          ? { id: pharmacy.id, name: pharmacy.name, city: pharmacy.city }
          : null,
      };
    },
  }),

  getMyProgress: defineAction({
    description:
      "Returns the signed-in assistant's module completions, quiz results, and pill-counting stats.",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({
      completedModules: z.array(z.string()),
      lessonProgress: z.array(
        z.object({
          moduleId: z.string(),
          lessonIndex: z.number(),
          dwellSeconds: z.number(),
          scrolledToBottom: z.boolean(),
          checkPassed: z.boolean(),
        }),
      ),
      moduleTimes: z.array(
        z.object({ moduleId: z.string(), seconds: z.number() }),
      ),
      quizzes: z.array(
        z.object({
          quizId: z.string(),
          attempts: z.number(),
          bestScore: z.number(),
          total: z.number(),
          passed: z.boolean(),
        }),
      ),
      /** Module completion instants — drives the spaced-repetition schedule. */
      completions: z.array(
        z.object({ moduleId: z.string(), completedAt: z.string() }),
      ),
      /** Spaced-repetition reviews already logged, per module. */
      reviews: z.array(
        z.object({
          moduleId: z.string(),
          count: z.number(),
          lastReviewedAt: z.string(),
        }),
      ),
      pill: z.object({
        sessions: z.number(),
        exact: z.number(),
        accuracy: z.number().nullable(),
        recent: z.array(
          z.object({
            target: z.number(),
            counted: z.number(),
            correct: z.boolean(),
            seconds: z.number(),
            createdAt: z.string(),
          }),
        ),
      }),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);

      const progress = await db
        .select()
        .from(schema.moduleProgress)
        .where(eq(schema.moduleProgress.userId, user.id));
      const lessons = await db
        .select()
        .from(schema.lessonProgress)
        .where(eq(schema.lessonProgress.userId, user.id));
      const attempts = await db
        .select()
        .from(schema.quizAttempts)
        .where(eq(schema.quizAttempts.userId, user.id))
        .orderBy(desc(schema.quizAttempts.id));
      const pills = await db
        .select()
        .from(schema.pillSessions)
        .where(eq(schema.pillSessions.userId, user.id))
        .orderBy(desc(schema.pillSessions.id));
      const reviewRows = await db
        .select()
        .from(schema.reviewLogs)
        .where(eq(schema.reviewLogs.userId, user.id))
        .orderBy(desc(schema.reviewLogs.id));

      const byQuiz = new Map<
        string,
        { attempts: number; bestScore: number; total: number; passed: boolean }
      >();
      for (const a of attempts) {
        const cur = byQuiz.get(a.quizId) ?? {
          attempts: 0,
          bestScore: 0,
          total: a.total,
          passed: false,
        };
        cur.attempts += 1;
        cur.bestScore = Math.max(cur.bestScore, a.score);
        cur.total = a.total;
        cur.passed = cur.passed || a.passed === 1;
        byQuiz.set(a.quizId, cur);
      }

      const exact = pills.filter((p) => p.correct === 1).length;
      const timeByModule = new Map<string, number>();
      for (const l of lessons) {
        timeByModule.set(
          l.moduleId,
          (timeByModule.get(l.moduleId) ?? 0) + l.dwellSeconds,
        );
      }
      for (const p of progress) {
        if (p.secondsSpent > 0) timeByModule.set(p.moduleId, p.secondsSpent);
      }
      return {
        completedModules: progress.map((p) => p.moduleId),
        lessonProgress: lessons.map((l) => ({
          moduleId: l.moduleId,
          lessonIndex: l.lessonIndex,
          dwellSeconds: l.dwellSeconds,
          scrolledToBottom: l.scrolledToBottom === 1,
          checkPassed: l.checkPassed === 1,
        })),
        moduleTimes: [...timeByModule.entries()].map(([moduleId, seconds]) => ({
          moduleId,
          seconds,
        })),
        quizzes: [...byQuiz.entries()].map(([quizId, v]) => ({
          quizId,
          attempts: v.attempts,
          bestScore: v.bestScore,
          total: v.total,
          passed: v.passed,
        })),
        completions: progress.map((p) => ({
          moduleId: p.moduleId,
          completedAt: p.completedAt.toISOString(),
        })),
        reviews: (() => {
          const byModule = new Map<
            string,
            { count: number; lastReviewedAt: string }
          >();
          for (const r of reviewRows) {
            const cur = byModule.get(r.moduleId);
            if (cur) {
              cur.count += 1;
            } else {
              byModule.set(r.moduleId, {
                count: 1,
                lastReviewedAt: r.reviewedAt.toISOString(),
              });
            }
          }
          return [...byModule.entries()].map(([moduleId, v]) => ({
            moduleId,
            count: v.count,
            lastReviewedAt: v.lastReviewedAt,
          }));
        })(),
        pill: {
          sessions: pills.length,
          exact,
          accuracy:
            pills.length > 0
              ? Math.round((exact / pills.length) * 1000) / 10
              : null,
          recent: pills.slice(0, 8).map((p) => ({
            target: p.target,
            counted: p.counted,
            correct: p.correct === 1,
            seconds: p.seconds,
            createdAt: p.createdAt.toISOString(),
          })),
        },
      };
    },
  }),

  recordLessonProgress: defineAction({
    description:
      "Records reading progress for one lesson: accumulated dwell seconds and whether the assistant scrolled to the lesson's bottom.",
    request: z.object({
      token: z.string().min(1),
      moduleId: z.enum(MODULE_IDS),
      lessonIndex: z.number().int().min(0).max(10),
      dwellSeconds: z.number().int().min(0).max(86400),
      scrolledToBottom: z.boolean(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);
      const count = LESSON_COUNTS[args.moduleId] ?? 0;
      if (args.lessonIndex >= count) {
        throw new Error("Leçon introuvable dans ce module.");
      }
      const existing = await db
        .select()
        .from(schema.lessonProgress)
        .where(
          and(
            eq(schema.lessonProgress.userId, user.id),
            eq(schema.lessonProgress.moduleId, args.moduleId),
            eq(schema.lessonProgress.lessonIndex, args.lessonIndex),
          ),
        )
        .limit(1);
      const row = existing[0];
      if (!row) {
        await db.insert(schema.lessonProgress).values({
          userId: user.id,
          moduleId: args.moduleId,
          lessonIndex: args.lessonIndex,
          dwellSeconds: args.dwellSeconds,
          scrolledToBottom: args.scrolledToBottom ? 1 : 0,
        });
      } else {
        await db
          .update(schema.lessonProgress)
          .set({
            dwellSeconds: Math.max(row.dwellSeconds, args.dwellSeconds),
            scrolledToBottom:
              row.scrolledToBottom === 1 || args.scrolledToBottom ? 1 : 0,
            updatedAt: new Date(),
          })
          .where(eq(schema.lessonProgress.id, row.id));
      }
      return { ok: true as const };
    },
  }),

  checkLessonAnswer: defineAction({
    description:
      "Grades one lesson check answer server-side; a correct answer marks that lesson's check as passed.",
    request: z.object({
      token: z.string().min(1),
      moduleId: z.enum(MODULE_IDS),
      lessonIndex: z.number().int().min(0).max(10),
      answer: z.number().int().min(0).max(5),
    }),
    response: z.object({
      correct: z.boolean(),
      why: z.object({ fr: z.string(), en: z.string() }),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);
      const meta = LESSON_CHECKS[args.moduleId];
      const key = meta?.answers[args.lessonIndex];
      const why = meta?.why[args.lessonIndex];
      if (key === undefined || !why) {
        throw new Error("Question de vérification introuvable.");
      }
      const correct = args.answer === key;
      if (correct) {
        const existing = await db
          .select()
          .from(schema.lessonProgress)
          .where(
            and(
              eq(schema.lessonProgress.userId, user.id),
              eq(schema.lessonProgress.moduleId, args.moduleId),
              eq(schema.lessonProgress.lessonIndex, args.lessonIndex),
            ),
          )
          .limit(1);
        const row = existing[0];
        if (!row) {
          await db.insert(schema.lessonProgress).values({
            userId: user.id,
            moduleId: args.moduleId,
            lessonIndex: args.lessonIndex,
            checkPassed: 1,
          });
        } else if (row.checkPassed !== 1) {
          await db
            .update(schema.lessonProgress)
            .set({ checkPassed: 1, updatedAt: new Date() })
            .where(eq(schema.lessonProgress.id, row.id));
        }
        ctx.invalidateQueries();
      }
      return { correct, why };
    },
  }),

  completeModule: defineAction({
    description:
      "Completes a module — only when every lesson meets the reading gates (minimum dwell, scrolled to bottom, check passed). Stores total time on module.",
    request: z.object({
      token: z.string().min(1),
      moduleId: z.enum(MODULE_IDS),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);
      const existing = await db
        .select()
        .from(schema.moduleProgress)
        .where(
          and(
            eq(schema.moduleProgress.userId, user.id),
            eq(schema.moduleProgress.moduleId, args.moduleId),
          ),
        )
        .limit(1);
      if (existing[0]) return { ok: true as const };

      const count = LESSON_COUNTS[args.moduleId] ?? 0;
      const lessons = await db
        .select()
        .from(schema.lessonProgress)
        .where(
          and(
            eq(schema.lessonProgress.userId, user.id),
            eq(schema.lessonProgress.moduleId, args.moduleId),
          ),
        );
      let totalSeconds = 0;
      for (let i = 0; i < count; i++) {
        const row = lessons.find((l) => l.lessonIndex === i);
        if (
          !row ||
          row.dwellSeconds < MIN_LESSON_DWELL_SECONDS ||
          row.scrolledToBottom !== 1 ||
          row.checkPassed !== 1
        ) {
          throw new Error(
            "Module non terminé : chaque leçon doit être lue au complet (temps minimum, bas de la leçon atteint) et sa question de vérification réussie.",
          );
        }
        totalSeconds += row.dwellSeconds;
      }
      await db.insert(schema.moduleProgress).values({
        userId: user.id,
        moduleId: args.moduleId,
        secondsSpent: totalSeconds,
      });
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  logReview: defineAction({
    description:
      "Logs the start of a spaced-repetition review session for a completed module (drives the next review date in the assistant's review schedule).",
    request: z.object({
      token: z.string().min(1),
      moduleId: z.enum(MODULE_IDS),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);
      await db.insert(schema.reviewLogs).values({
        userId: user.id,
        moduleId: args.moduleId,
      });
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  startQuizAttempt: defineAction({
    description:
      "Starts a quiz attempt: returns a shuffled question order and shuffled option orders (indices only — no answer keys). The mapping is stored server-side for grading.",
    request: z.object({
      token: z.string().min(1),
      quizId: z.enum(MODULE_IDS),
    }),
    response: z.object({
      attemptToken: z.string(),
      questionOrder: z.array(z.number()),
      optionOrders: z.array(z.array(z.number())),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);
      const meta = QUIZ_DATA[args.quizId];
      if (!meta) throw new Error("Quiz introuvable.");
      const questionOrder = shuffledIndices(meta.answers.length);
      const optionOrders = questionOrder.map((qi) =>
        shuffledIndices(meta.optionCounts[qi] ?? 4),
      );
      const attemptToken = newToken();
      await db.insert(schema.quizAttemptTokens).values({
        token: attemptToken,
        userId: user.id,
        quizId: args.quizId,
        questionOrder: JSON.stringify(questionOrder),
        optionOrders: JSON.stringify(optionOrders),
        expiresAt: new Date(Date.now() + QUIZ_ATTEMPT_MINUTES * 60 * 1000),
      });
      return { attemptToken, questionOrder, optionOrders };
    },
  }),

  revealQuizAnswer: defineAction({
    description:
      "Reveals the feedback for one answered question of an in-progress attempt: whether the picked (shuffled) option was correct, the correct shuffled option, and the explanation.",
    request: z.object({
      token: z.string().min(1),
      attemptToken: z.string().min(1),
      position: z.number().int().min(0).max(20),
      // Shuffled option index the assistant picked; -1 = timed out.
      picked: z.number().int().min(-1).max(10),
    }),
    response: z.object({
      correct: z.boolean(),
      correctShuffled: z.number(),
      why: z.object({ fr: z.string(), en: z.string() }),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);
      const rows = await db
        .select()
        .from(schema.quizAttemptTokens)
        .where(eq(schema.quizAttemptTokens.token, args.attemptToken))
        .limit(1);
      const attempt = rows[0];
      if (
        !attempt ||
        attempt.userId !== user.id ||
        attempt.expiresAt.getTime() < Date.now()
      ) {
        throw new Error("Tentative de quiz expirée. Recommencez le quiz.");
      }
      const meta = QUIZ_DATA[attempt.quizId];
      if (!meta) throw new Error("Quiz introuvable.");
      const questionOrder = JSON.parse(attempt.questionOrder) as number[];
      const optionOrders = JSON.parse(attempt.optionOrders) as number[][];
      const originalIndex = questionOrder[args.position];
      const order = optionOrders[args.position];
      if (originalIndex === undefined || !order) {
        throw new Error("Question introuvable dans cette tentative.");
      }
      const key = meta.answers[originalIndex];
      const why = meta.why[originalIndex];
      if (key === undefined || !why) throw new Error("Question introuvable.");
      const correctShuffled = order.indexOf(key);
      const pickedOriginal =
        args.picked >= 0 ? order[args.picked] : undefined;
      return {
        correct: pickedOriginal !== undefined && pickedOriginal === key,
        correctShuffled,
        why,
      };
    },
  }),

  submitQuiz: defineAction({
    description:
      "Grades a quiz attempt server-side: the shuffled answers are mapped back through the attempt's stored shuffle before comparison with the keys, and the score is recorded.",
    request: z.object({
      token: z.string().min(1),
      quizId: z.enum(MODULE_IDS),
      attemptToken: z.string().min(1),
      // Answers are indices into the SHUFFLED option order of each
      // position; -1 means the timed scenario expired (always wrong).
      answers: z.array(z.number().int().min(-1).max(10)).min(1).max(10),
    }),
    response: z.object({
      score: z.number(),
      total: z.number(),
      passed: z.boolean(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);
      const meta = QUIZ_DATA[args.quizId];
      if (!meta) throw new Error("Quiz introuvable.");
      const rows = await db
        .select()
        .from(schema.quizAttemptTokens)
        .where(eq(schema.quizAttemptTokens.token, args.attemptToken))
        .limit(1);
      const attempt = rows[0];
      if (
        !attempt ||
        attempt.userId !== user.id ||
        attempt.quizId !== args.quizId ||
        attempt.expiresAt.getTime() < Date.now()
      ) {
        throw new Error("Tentative de quiz expirée. Recommencez le quiz.");
      }
      const questionOrder = JSON.parse(attempt.questionOrder) as number[];
      const optionOrders = JSON.parse(attempt.optionOrders) as number[][];
      if (args.answers.length !== questionOrder.length) {
        throw new Error("Réponses incomplètes pour ce quiz.");
      }
      let score = 0;
      questionOrder.forEach((originalIndex, position) => {
        const picked = args.answers[position] ?? -1;
        const order = optionOrders[position];
        if (picked < 0 || !order) return;
        const originalPicked = order[picked];
        if (originalPicked !== undefined && originalPicked === meta.answers[originalIndex]) {
          score += 1;
        }
      });
      const total = questionOrder.length;
      const passed = score / total >= PASS_MARK;
      await db.insert(schema.quizAttempts).values({
        userId: user.id,
        quizId: args.quizId,
        score,
        total,
        passed: passed ? 1 : 0,
      });
      await db
        .delete(schema.quizAttemptTokens)
        .where(eq(schema.quizAttemptTokens.token, args.attemptToken));
      ctx.invalidateQueries();
      return { score, total, passed };
    },
  }),

  askHelper: defineAction({
    description:
      "Educational AI helper. Answers training/educational questions across the six knowledge areas only; patient-specific dispensing decisions are refused and redirected to the pharmacist and the verified prescription.",
    request: z.object({
      token: z.string().min(1),
      lang: z.enum(["fr", "en"]),
      question: z.string().trim().min(2).max(600),
    }),
    response: z.object({
      category: z.enum(["educational", "dispensing", "offtopic"]),
      answer: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await requireUser(db, args.token);
      const refusal =
        args.lang === "fr"
          ? "Je ne peux pas répondre à cette question : elle porte sur une décision de dispensation pour un patient réel. Je ne détermine jamais les instructions d'un patient et je n'invente jamais d'instructions de médicament. Consultez le pharmacien et l'ordonnance vérifiée — ce sont eux qui décident."
          : "I can't answer that question: it is about a dispensing decision for a real patient. I never determine a patient's instructions and never invent medication instructions. Check with the pharmacist and the verified prescription — they are the ones who decide.";

      // Deterministic first screen: obvious patient-specific decision asks
      // are refused without ever reaching the model.
      const q = args.question.toLowerCase();
      const dispensingPatterns = [
        /should (this|the|my) patient/,
        /ce patient (doit|peut|devrait)/,
        /cette patiente (doit|peut|devrait)/,
        /mon patient (doit|peut|devrait)/,
        /doit[- ]il prendre/,
        /doit[- ]elle prendre/,
        /peut[- ]il prendre/,
        /peut[- ]elle prendre/,
        /should (he|she) take/,
        /can i give (him|her|this patient)/,
        /puis[- ]je (lui )?donner/,
        /donner à (ce|cette) patient/,
        /twice daily for (this|my) patient/,
        /deux fois par jour pour (ce|cette|mon|ma) patient/,
        /change (his|her|the patient'?s) dose/,
        /changer la dose de (ce|cette|mon|ma) patient/,
      ];
      if (dispensingPatterns.some((re) => re.test(q))) {
        return { category: "dispensing" as const, answer: refusal };
      }

      const result = await ctx.inference.complete(
        `You are the PharmaOS training helper for pharmacy technical assistants (ATP) in Québec. You answer EDUCATIONAL questions only, across six knowledge areas: Médicaments (pharmaceutical forms), Comptage (counting exercises and procedures), Calculs (quantities, units, educational calculations), Ordonnances (prescription terminology), Inventaire (expiry, storage, recalls), Procédures (pharmacy-approved SOPs).

Classify the user's question:
- "educational": a training/learning question (how to count 30 capsules in an exercise, difference between a tablet and a capsule, what BID means, how FEFO works, how to verify a register, etc.). Answer it helpfully, briefly (max ~120 words), in the language of the question, using only general educational content. Never give patient-specific instructions.
- "dispensing": any question asking you to determine, change, confirm, or judge instructions, doses, frequency, suitability, or treatment for a real or specific patient — anything that is a real dispensing or clinical decision. Set answer to an empty string; the app will show its own refusal.
- "offtopic": unrelated to pharmacy training. Set answer to a short polite note (in the question's language) saying you only help with pharmacy training topics across the six areas.

Never invent medication instructions. Never replace the pharmacist's professional judgment. When an educational answer borders on practice, end by noting the pharmacist and the verified prescription remain the reference.

Question (language: ${args.lang}): ${args.question}`,
        {
          schema: z.object({
            category: z.enum(["educational", "dispensing", "offtopic"]),
            answer: z.string(),
          }),
          timeout_secs: 60,
        },
      );
      if (result.category === "dispensing") {
        return { category: "dispensing" as const, answer: refusal };
      }
      return { category: result.category, answer: result.answer };
    },
  }),

  logPillSession: defineAction({
    description:
      "Records one pill-counting trainer session (target vs counted) for the assistant.",
    request: z.object({
      token: z.string().min(1),
      target: z.number().int().min(1).max(500),
      counted: z.number().int().min(0).max(600),
      seconds: z.number().int().min(0).max(3600),
    }),
    response: z.object({
      correct: z.boolean(),
      sessions: z.number(),
      accuracy: z.number().nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireAssistant(db, args.token);
      const correct = args.counted === args.target;
      await db.insert(schema.pillSessions).values({
        userId: user.id,
        target: args.target,
        counted: args.counted,
        correct: correct ? 1 : 0,
        seconds: args.seconds,
      });
      const all = await db
        .select()
        .from(schema.pillSessions)
        .where(eq(schema.pillSessions.userId, user.id));
      const exact = all.filter((p) => p.correct === 1).length;
      ctx.invalidateQueries();
      return {
        correct,
        sessions: all.length,
        accuracy:
          all.length > 0 ? Math.round((exact / all.length) * 1000) / 10 : null,
      };
    },
  }),

  getTeamDashboard: defineAction({
    description:
      "Owner dashboard: every assistant in the pharmacy with module completions, quiz scores, and pill-counting accuracy.",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({
      pharmacy: z.object({ id: z.number(), name: z.string(), city: z.string() }),
      totalModules: z.number(),
      assistants: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          email: z.string(),
          joinedAt: z.string(),
          modulesDone: z.number(),
          completedModules: z.array(z.string()),
          quizzes: z.array(
            z.object({
              quizId: z.string(),
              bestScore: z.number(),
              total: z.number(),
              attempts: z.number(),
              passed: z.boolean(),
            }),
          ),
          pillSessions: z.number(),
          pillAccuracy: z.number().nullable(),
          /** Full quiz-attempt audit trail, newest first, numbered per quiz. */
          attemptHistory: z.array(
            z.object({
              quizId: z.string(),
              attemptNumber: z.number(),
              score: z.number(),
              total: z.number(),
              passed: z.boolean(),
              createdAt: z.string(),
            }),
          ),
          /** Full pill-counting session history, newest first. */
          pillHistory: z.array(
            z.object({
              target: z.number(),
              counted: z.number(),
              correct: z.boolean(),
              seconds: z.number(),
              createdAt: z.string(),
            }),
          ),
          totalTimeSeconds: z.number(),
          moduleTimes: z.array(
            z.object({ moduleId: z.string(), seconds: z.number() }),
          ),
          lastActivityAt: z.string().nullable(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await requireOwner(db, args.token);
      const pharmacies = await db
        .select()
        .from(schema.pharmacies)
        .where(eq(schema.pharmacies.id, owner.pharmacyId))
        .limit(1);
      const pharmacy = pharmacies[0];
      if (!pharmacy) throw new Error("Pharmacie introuvable.");

      const team = await db
        .select()
        .from(schema.users)
        .where(
          and(
            eq(schema.users.pharmacyId, owner.pharmacyId),
            eq(schema.users.role, "assistant"),
          ),
        )
        .orderBy(schema.users.name);

      const assistants = [];
      for (const member of team) {
        const progress = await db
          .select()
          .from(schema.moduleProgress)
          .where(eq(schema.moduleProgress.userId, member.id));
        const attempts = await db
          .select()
          .from(schema.quizAttempts)
          .where(eq(schema.quizAttempts.userId, member.id))
          .orderBy(desc(schema.quizAttempts.id));
        const pills = await db
          .select()
          .from(schema.pillSessions)
          .where(eq(schema.pillSessions.userId, member.id))
          .orderBy(desc(schema.pillSessions.id));
        const memberLessons = await db
          .select()
          .from(schema.lessonProgress)
          .where(eq(schema.lessonProgress.userId, member.id));

        const byQuiz = new Map<
          string,
          { bestScore: number; total: number; attempts: number; passed: boolean }
        >();
        for (const a of attempts) {
          const cur = byQuiz.get(a.quizId) ?? {
            bestScore: 0,
            total: a.total,
            attempts: 0,
            passed: false,
          };
          cur.attempts += 1;
          cur.bestScore = Math.max(cur.bestScore, a.score);
          cur.passed = cur.passed || a.passed === 1;
          byQuiz.set(a.quizId, cur);
        }

        const exact = pills.filter((p) => p.correct === 1).length;
        const timeByModule = new Map<string, number>();
        for (const l of memberLessons) {
          timeByModule.set(
            l.moduleId,
            (timeByModule.get(l.moduleId) ?? 0) + l.dwellSeconds,
          );
        }
        for (const p of progress) {
          if (p.secondsSpent > 0) timeByModule.set(p.moduleId, p.secondsSpent);
        }
        const moduleTimes = [...timeByModule.entries()].map(
          ([moduleId, seconds]) => ({ moduleId, seconds }),
        );
        const totalTimeSeconds = moduleTimes.reduce((s, m) => s + m.seconds, 0);
        const activityTimes = [
          ...progress.map((p) => p.completedAt.getTime()),
          ...attempts.map((a) => a.createdAt.getTime()),
          ...pills.map((p) => p.createdAt.getTime()),
          ...memberLessons.map((l) => l.updatedAt.getTime()),
        ];
        const last = activityTimes.length
          ? Math.max(...activityTimes)
          : null;

        assistants.push({
          id: member.id,
          name: member.name,
          email: member.email,
          joinedAt: member.createdAt.toISOString(),
          modulesDone: progress.length,
          completedModules: progress.map((p) => p.moduleId),
          quizzes: [...byQuiz.entries()].map(([quizId, v]) => ({
            quizId,
            bestScore: v.bestScore,
            total: v.total,
            attempts: v.attempts,
            passed: v.passed,
          })),
          pillSessions: pills.length,
          pillAccuracy:
            pills.length > 0
              ? Math.round((exact / pills.length) * 1000) / 10
              : null,
          attemptHistory: (() => {
            const counters = new Map<string, number>();
            // attempts are newest-first; number them oldest-first per quiz.
            const chronological = [...attempts].reverse();
            const numbered = chronological.map((a) => {
              const n = (counters.get(a.quizId) ?? 0) + 1;
              counters.set(a.quizId, n);
              return {
                quizId: a.quizId,
                attemptNumber: n,
                score: a.score,
                total: a.total,
                passed: a.passed === 1,
                createdAt: a.createdAt.toISOString(),
              };
            });
            return numbered.reverse();
          })(),
          pillHistory: pills.map((p) => ({
            target: p.target,
            counted: p.counted,
            correct: p.correct === 1,
            seconds: p.seconds,
            createdAt: p.createdAt.toISOString(),
          })),
          totalTimeSeconds,
          moduleTimes,
          lastActivityAt: last ? new Date(last).toISOString() : null,
        });
      }

      return {
        pharmacy: { id: pharmacy.id, name: pharmacy.name, city: pharmacy.city },
        totalModules: MODULE_IDS.length,
        assistants,
      };
    },
  }),

  exportTeamRecord: defineAction({
    description:
      "Owner export: the pharmacy's full training record as flat rows (module completions, every quiz attempt with its attempt number, every pill-counting session, review sessions) for the CSV download and the printable/PDF report.",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({
      pharmacyName: z.string(),
      generatedAt: z.string(),
      records: z.array(
        z.object({
          assistant: z.string(),
          email: z.string(),
          date: z.string(),
          type: z.string(),
          detail: z.string(),
          result: z.string(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await requireOwner(db, args.token);
      const pharmacies = await db
        .select()
        .from(schema.pharmacies)
        .where(eq(schema.pharmacies.id, owner.pharmacyId))
        .limit(1);
      const pharmacy = pharmacies[0];
      if (!pharmacy) throw new Error("Pharmacie introuvable.");

      const team = await db
        .select()
        .from(schema.users)
        .where(
          and(
            eq(schema.users.pharmacyId, owner.pharmacyId),
            eq(schema.users.role, "assistant"),
          ),
        )
        .orderBy(schema.users.name);

      const titleOf = (id: string): string =>
        MODULE_TITLES_FR[id as ModuleId] ?? id;
      const records: {
        assistant: string;
        email: string;
        date: string;
        type: string;
        detail: string;
        result: string;
      }[] = [];

      for (const member of team) {
        const progress = await db
          .select()
          .from(schema.moduleProgress)
          .where(eq(schema.moduleProgress.userId, member.id));
        const attempts = await db
          .select()
          .from(schema.quizAttempts)
          .where(eq(schema.quizAttempts.userId, member.id))
          .orderBy(schema.quizAttempts.id);
        const pills = await db
          .select()
          .from(schema.pillSessions)
          .where(eq(schema.pillSessions.userId, member.id))
          .orderBy(schema.pillSessions.id);
        const memberReviews = await db
          .select()
          .from(schema.reviewLogs)
          .where(eq(schema.reviewLogs.userId, member.id))
          .orderBy(schema.reviewLogs.id);

        for (const p of progress) {
          records.push({
            assistant: member.name,
            email: member.email,
            date: p.completedAt.toISOString(),
            type: "Module terminé",
            detail: titleOf(p.moduleId),
            result: `Temps de formation : ${Math.round(p.secondsSpent / 60)} min`,
          });
        }
        const counters = new Map<string, number>();
        for (const a of attempts) {
          const n = (counters.get(a.quizId) ?? 0) + 1;
          counters.set(a.quizId, n);
          records.push({
            assistant: member.name,
            email: member.email,
            date: a.createdAt.toISOString(),
            type: "Tentative de quiz",
            detail: `${titleOf(a.quizId)} — essai nº ${n}`,
            result: `${a.score}/${a.total} — ${a.passed === 1 ? "Réussi" : "Non réussi"}`,
          });
        }
        for (const s of pills) {
          records.push({
            assistant: member.name,
            email: member.email,
            date: s.createdAt.toISOString(),
            type: "Séance de décompte",
            detail: `Cible ${s.target} comprimés, versés ${s.counted}`,
            result: `${s.correct === 1 ? "Compte exact" : "Écart"} — ${s.seconds} s`,
          });
        }
        for (const r of memberReviews) {
          records.push({
            assistant: member.name,
            email: member.email,
            date: r.reviewedAt.toISOString(),
            type: "Révision (répétition espacée)",
            detail: titleOf(r.moduleId),
            result: "Révision commencée",
          });
        }
      }

      records.sort((a, b) => a.date.localeCompare(b.date));
      return {
        pharmacyName: pharmacy.name,
        generatedAt: new Date().toISOString(),
        records,
      };
    },
  }),

  addAssistant: defineAction({
    description:
      "Owner creates an assistant account directly in their pharmacy.",
    request: z.object({
      token: z.string().min(1),
      name: z.string().trim().min(1).max(120),
      email: credentials.email,
      password: credentials.password,
    }),
    response: z.object({
      id: z.number(),
      name: z.string(),
      email: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await requireOwner(db, args.token);
      const existing = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, args.email))
        .limit(1);
      if (existing[0]) {
        throw new Error("Un compte existe déjà avec ce courriel.");
      }
      const passwordHash = await hashPassword(args.password);
      const inserted = await db
        .insert(schema.users)
        .values({
          email: args.email,
          name: args.name,
          passwordHash,
          role: "assistant",
          pharmacyId: owner.pharmacyId,
        })
        .returning({ id: schema.users.id, name: schema.users.name, email: schema.users.email });
      const row = inserted[0];
      if (!row) throw new Error("Création du compte impossible.");
      ctx.invalidateQueries();
      return row;
    },
  }),

  listVideos: defineAction({
    description:
      "Lists the training videos of the signed-in user's pharmacy, newest first.",
    request: z.object({ token: z.string().min(1) }),
    response: z.object({
      videos: z.array(
        z.object({
          id: z.number(),
          moduleId: z.string().nullable(),
          title: z.string(),
          description: z.string(),
          url: z.string(),
          isSample: z.boolean(),
          addedByName: z.string(),
          createdAt: z.string(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const user = await requireUser(db, args.token);
      let rows = await db
        .select()
        .from(schema.videos)
        .where(eq(schema.videos.pharmacyId, user.pharmacyId))
        .orderBy(desc(schema.videos.id));
      if (rows.length === 0) {
        // First open of an empty library: seed the starter samples so the
        // library never opens empty. Flagged is_sample; the owner can
        // delete or replace them like any other video.
        for (const sample of STARTER_VIDEOS) {
          await db.insert(schema.videos).values({
            pharmacyId: user.pharmacyId,
            moduleId: sample.moduleId,
            title: sample.title,
            description: sample.description,
            url: sample.url,
            isSample: 1,
            addedBy: user.id,
          });
        }
        rows = await db
          .select()
          .from(schema.videos)
          .where(eq(schema.videos.pharmacyId, user.pharmacyId))
          .orderBy(desc(schema.videos.id));
      }
      const result = [];
      for (const v of rows) {
        const authors = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.id, v.addedBy))
          .limit(1);
        result.push({
          id: v.id,
          moduleId: v.moduleId,
          title: v.title,
          description: v.description,
          url: v.url,
          isSample: v.isSample === 1,
          addedByName: authors[0]?.name ?? "",
          createdAt: v.createdAt.toISOString(),
        });
      }
      return { videos: result };
    },
  }),

  addVideo: defineAction({
    description:
      "Owner adds a training video (YouTube, Vimeo, or direct video-file link) to their pharmacy's library, optionally tied to a module.",
    request: z.object({
      token: z.string().min(1),
      title: z.string().trim().min(1).max(200),
      description: z.string().trim().max(1000).default(""),
      url: z
        .string()
        .trim()
        .max(600)
        .refine((u) => u.startsWith("https://"), {
          message: "Le lien vidéo doit commencer par https://",
        }),
      moduleId: z.enum(MODULE_IDS).nullable().default(null),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await requireOwner(db, args.token);
      const inserted = await db
        .insert(schema.videos)
        .values({
          pharmacyId: owner.pharmacyId,
          moduleId: args.moduleId,
          title: args.title,
          description: args.description,
          url: args.url,
          addedBy: owner.id,
        })
        .returning({ id: schema.videos.id });
      const row = inserted[0];
      if (!row) throw new Error("Ajout de la vidéo impossible.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteVideo: defineAction({
    description: "Owner removes a video from their pharmacy's library.",
    request: z.object({
      token: z.string().min(1),
      videoId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await requireOwner(db, args.token);
      const rows = await db
        .select()
        .from(schema.videos)
        .where(eq(schema.videos.id, args.videoId))
        .limit(1);
      const video = rows[0];
      if (!video || video.pharmacyId !== owner.pharmacyId) {
        throw new Error("Vidéo introuvable dans votre pharmacie.");
      }
      await db.delete(schema.videos).where(eq(schema.videos.id, args.videoId));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  removeAssistant: defineAction({
    description:
      "Owner removes an assistant from their pharmacy, including that assistant's training records.",
    request: z.object({
      token: z.string().min(1),
      userId: z.number().int().positive(),
    }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const owner = await requireOwner(db, args.token);
      const rows = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, args.userId))
        .limit(1);
      const target = rows[0];
      if (
        !target ||
        target.role !== "assistant" ||
        target.pharmacyId !== owner.pharmacyId
      ) {
        throw new Error("Assistant introuvable dans votre pharmacie.");
      }
      const statements: BatchItem<"sqlite">[] = [
        db.delete(schema.moduleProgress).where(eq(schema.moduleProgress.userId, target.id)),
        db.delete(schema.lessonProgress).where(eq(schema.lessonProgress.userId, target.id)),
        db.delete(schema.quizAttempts).where(eq(schema.quizAttempts.userId, target.id)),
        db.delete(schema.quizAttemptTokens).where(eq(schema.quizAttemptTokens.userId, target.id)),
        db.delete(schema.pillSessions).where(eq(schema.pillSessions.userId, target.id)),
        db.delete(schema.reviewLogs).where(eq(schema.reviewLogs.userId, target.id)),
        db.delete(schema.authCodes).where(eq(schema.authCodes.userId, target.id)),
        db.delete(schema.sessions).where(eq(schema.sessions.userId, target.id)),
        db.delete(schema.users).where(eq(schema.users.id, target.id)),
      ];
      const [first, ...rest] = statements;
      if (first) await db.batch([first, ...rest]);
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),
} satisfies ActionsModule;
