// Drizzle schema for PharmaOS.
//
// pharmacies: one row per pharmacy (created by an owner at signup).
// users: owners and assistants; every user belongs to exactly one pharmacy.
// sessions: opaque login tokens (30-day expiry).
// module_progress / quiz_attempts / pill_sessions: training records,
// written only through actions on behalf of the signed-in assistant.

import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const pharmacies = sqliteTable("pharmacies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  city: text("city").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["owner", "assistant"] }).notNull(),
  /** 1 once the signup email-verification code has been confirmed. */
  emailVerified: integer("email_verified").notNull().default(1),
  pharmacyId: integer("pharmacy_id")
    .notNull()
    .references(() => pharmacies.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sessions = sqliteTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

export const moduleProgress = sqliteTable("module_progress", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  moduleId: text("module_id").notNull(),
  /** Total seconds spent on the module's lessons when it was completed. */
  secondsSpent: integer("seconds_spent").notNull().default(0),
  completedAt: integer("completed_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** Per-lesson reading gates: dwell time, scroll-to-bottom, check passed. */
export const lessonProgress = sqliteTable("lesson_progress", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  moduleId: text("module_id").notNull(),
  lessonIndex: integer("lesson_index").notNull(),
  dwellSeconds: integer("dwell_seconds").notNull().default(0),
  scrolledToBottom: integer("scrolled_to_bottom").notNull().default(0),
  checkPassed: integer("check_passed").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * One row per quiz attempt started: holds the shuffled question order and
 * per-question option orders so server-side grading can map the shuffled
 * answers the client sends back to the original answer keys.
 */
export const quizAttemptTokens = sqliteTable("quiz_attempt_tokens", {
  token: text("token").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  quizId: text("quiz_id").notNull(),
  questionOrder: text("question_order").notNull(),
  optionOrders: text("option_orders").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

export const quizAttempts = sqliteTable("quiz_attempts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  quizId: text("quiz_id").notNull(),
  score: integer("score").notNull(),
  total: integer("total").notNull(),
  passed: integer("passed").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const pillSessions = sqliteTable("pill_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  target: integer("target").notNull(),
  counted: integer("counted").notNull(),
  correct: integer("correct").notNull(),
  seconds: integer("seconds").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * Short-lived 6-digit codes for email verification and password reset.
 * One live code per (user, purpose); a new request replaces the old one.
 * No mail channel exists in-artifact, so codes are delivered in-app.
 */
export const authCodes = sqliteTable("auth_codes", {
  code: text("code").notNull(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  purpose: text("purpose", { enum: ["verify", "reset"] }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.purpose] })]);

/** One row per spaced-repetition review an assistant starts for a module. */
export const reviewLogs = sqliteTable("review_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  moduleId: text("module_id").notNull(),
  reviewedAt: integer("reviewed_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const videos = sqliteTable("videos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pharmacyId: integer("pharmacy_id")
    .notNull()
    .references(() => pharmacies.id),
  moduleId: text("module_id"),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  url: text("url").notNull(),
  /** 1 for the seeded starter samples (owner can replace or remove them). */
  isSample: integer("is_sample").notNull().default(0),
  addedBy: integer("added_by")
    .notNull()
    .references(() => users.id),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
