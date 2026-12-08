import "server-only";

import type { Db } from "@bloomy/db";
import { waterLog, type WaterLog } from "@bloomy/db/schema/body";
import { and, desc, eq, gte, lte, sum } from "drizzle-orm";

import { dayFor, weekDays } from "@/server/shared/day";

export async function addWater(db: Db, userId: string, ml: number): Promise<WaterLog> {
  const [log] = await db
    .insert(waterLog)
    .values({ userId, ml, day: dayFor() })
    .returning();

  return log;
}

export async function removeLastWater(
  db: Db,
  userId: string,
  day: string,
): Promise<WaterLog | null> {
  const [last] = await db
    .select()
    .from(waterLog)
    .where(and(eq(waterLog.userId, userId), eq(waterLog.day, day)))
    .orderBy(desc(waterLog.createdAt))
    .limit(1);

  if (!last) return null;

  const deleted = await db
    .delete(waterLog)
    .where(eq(waterLog.id, last.id))
    .returning();

  // double-tap concorrente: se outra request já apagou esta linha, não minta sucesso
  return deleted.length > 0 ? last : null;
}

export async function getWaterDay(
  db: Db,
  userId: string,
  day: string,
): Promise<{ logs: WaterLog[]; totalMl: number }> {
  const logs = await db
    .select()
    .from(waterLog)
    .where(and(eq(waterLog.userId, userId), eq(waterLog.day, day)))
    .orderBy(desc(waterLog.createdAt));

  return { logs, totalMl: logs.reduce((acc, l) => acc + l.ml, 0) };
}

/** Total de água de cada dia da semana (seg→dom): uma consulta agrupada; dia sem registro = 0. */
export async function waterWeek(
  db: Db,
  userId: string,
  now: Date = new Date(),
): Promise<{ day: string; totalMl: number }[]> {
  const days = weekDays(dayFor(now));

  const rows = await db
    .select({ day: waterLog.day, totalMl: sum(waterLog.ml) })
    .from(waterLog)
    .where(and(eq(waterLog.userId, userId), gte(waterLog.day, days[0]), lte(waterLog.day, days[6])))
    .groupBy(waterLog.day);

  const byDay = new Map(rows.map((r) => [r.day, Number(r.totalMl)]));
  return days.map((day) => ({ day, totalMl: byDay.get(day) ?? 0 }));
}
