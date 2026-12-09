import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { user } from "./auth";
import { timestampMs } from "./_columns";
import { workoutSession } from "./workout";

/** Atividade lida do Health Connect no aparelho e registrada pela dona. Ligada a uma
 *  sessão do Bloomy (`workoutSessionId`), não aparece nem conta sozinha: a sessão
 *  mostra as kcal e a FC dela. */
export const activity = sqliteTable(
  "activity",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    hcId: text("hc_id").notNull(), // platformId do Health Connect
    type: text("type").notNull(), // workoutType cru
    day: text("day").notNull(), // dia do fim, fuso BR (ADR-0002)
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    endedAt: integer("ended_at", { mode: "timestamp_ms" }).notNull(),
    kcal: integer("kcal"),
    hrAvg: integer("hr_avg"),
    hrMax: integer("hr_max"),
    hrSamples: text("hr_samples", { mode: "json" }).$type<number[]>().default(sql`'[]'`).notNull(),
    distanceM: real("distance_m"),
    steps: integer("steps"),
    source: text("source"),
    workoutSessionId: text("workout_session_id").references(() => workoutSession.id, {
      onDelete: "set null",
    }),
    createdAt: timestampMs("created_at"),
  },
  (table) => [
    uniqueIndex("activity_user_hc_idx").on(table.userId, table.hcId),
    uniqueIndex("activity_session_idx").on(table.workoutSessionId),
    index("activity_user_day_idx").on(table.userId, table.day),
  ],
);

export type Activity = typeof activity.$inferSelect;
