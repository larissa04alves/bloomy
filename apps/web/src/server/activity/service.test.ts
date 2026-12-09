import { afterAll, describe, expect, test } from "bun:test";

import type { Db } from "@bloomy/db";
import { activity } from "@bloomy/db/schema/activity";
import { setLog, workoutSession } from "@bloomy/db/schema/workout";
import { eq } from "drizzle-orm";

import type { ActivityRegistration } from "@/lib/api-types";
import { cleanupTestDbs, createTestDb, createTestUser } from "@/server/shared/test-db";
import { createWorkout } from "@/server/workout/service";

import {
  activityWeek,
  activityWeeks,
  deleteImportedActivities,
  movedOn,
  parseWeekStart,
  registerActivities,
  removeActivity,
  sessionWithActivity,
  unlinkActivity,
} from "./service";

afterAll(cleanupTestDbs);

/** Instante no fuso BR. */
const br = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00-03:00`);
const NOW = br("2026-12-09", "12:00"); // quarta; semana de 07/12

const reg = (
  hcId: string,
  day: string,
  from: string,
  to: string,
  over: Partial<ActivityRegistration> = {},
): ActivityRegistration => ({
  hcId,
  type: "crossTraining",
  startedAt: br(day, from).toISOString(),
  endedAt: br(day, to).toISOString(),
  kcal: null,
  hrAvg: null,
  hrMax: null,
  hrSamples: [],
  distanceM: null,
  steps: null,
  source: "Samsung Health",
  linkSessionId: null,
  ...over,
});

async function setup(db: Db, userId = "user-test") {
  await createTestUser(db, userId);
  const w = await createWorkout(db, userId, {
    name: "Pernas",
    focuses: ["legs"],
    exercises: [{ name: "Agachamento", targetSets: 3, targetReps: 10, restSeconds: 45, position: 0 }],
  });
  return { userId, workoutId: w.id };
}

async function insertSession(
  db: Db,
  userId: string,
  workoutId: string,
  start: Date,
  end: Date | null,
  setsDone = 0,
) {
  const [s] = await db
    .insert(workoutSession)
    .values({ userId, workoutId, day: start.toISOString().slice(0, 10), startedAt: start, completedAt: end })
    .returning();
  // `day` é o dia do início no fuso BR, como o startSession grava
  await db
    .update(workoutSession)
    .set({ day: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(start) })
    .where(eq(workoutSession.id, s.id));
  if (setsDone) {
    await db.insert(setLog).values(
      Array.from({ length: setsDone }, (_, i) => ({
        sessionId: s.id,
        userId,
        exerciseName: "Agachamento",
        setIndex: i + 1,
        done: true,
      })),
    );
  }
  return s.id;
}

describe("registerActivities", () => {
  test("a mesma atividade enviada duas vezes vira uma linha só", async () => {
    const db = await createTestDb();
    const { userId } = await setup(db);

    expect(await registerActivities(db, userId, [reg("hc-1", "2026-12-09", "07:00", "07:50")])).toEqual({ created: 1 });
    expect(await registerActivities(db, userId, [reg("hc-1", "2026-12-09", "07:00", "07:50")])).toEqual({ created: 0 });

    expect(await db.select().from(activity)).toHaveLength(1);
  });

  test("grava a atividade com o dia do fim no fuso BR", async () => {
    const db = await createTestDb();
    const { userId } = await setup(db);

    await registerActivities(db, userId, [reg("hc-1", "2026-12-08", "23:30", "23:59", { endedAt: br("2026-12-09", "00:20").toISOString() })]);

    const [row] = await db.select().from(activity);
    expect(row.day).toBe("2026-12-09");
  });

  test("liga à sessão concluída sobreposta", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    const s = await insertSession(db, userId, workoutId, br("2026-12-09", "07:00"), br("2026-12-09", "08:00"));

    await registerActivities(db, userId, [reg("hc-1", "2026-12-09", "07:05", "07:55", { linkSessionId: s })]);

    const [row] = await db.select().from(activity);
    expect(row.workoutSessionId).toBe(s);
  });

  test("link inválido é gravado solto: sessão de outra pessoa, aberta, já ligada ou sem cruzamento", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    const other = await setup(db, "user-other");
    const alheia = await insertSession(db, other.userId, other.workoutId, br("2026-12-09", "07:00"), br("2026-12-09", "08:00"));
    const aberta = await insertSession(db, userId, workoutId, br("2026-12-09", "11:00"), null);
    const ligada = await insertSession(db, userId, workoutId, br("2026-12-08", "07:00"), br("2026-12-08", "08:00"));
    const longe = await insertSession(db, userId, workoutId, br("2026-12-07", "07:00"), br("2026-12-07", "08:00"));
    await registerActivities(db, userId, [reg("hc-0", "2026-12-08", "07:00", "08:00", { linkSessionId: ligada })]);

    await registerActivities(db, userId, [
      reg("hc-1", "2026-12-09", "07:00", "08:00", { linkSessionId: alheia }),
      reg("hc-2", "2026-12-09", "11:00", "11:30", { linkSessionId: aberta }),
      reg("hc-3", "2026-12-08", "07:00", "08:00", { linkSessionId: ligada }),
      reg("hc-4", "2026-12-07", "18:00", "19:00", { linkSessionId: longe }),
    ]);

    const rows = await db.select().from(activity);
    const byHc = new Map(rows.map((r) => [r.hcId, r.workoutSessionId]));
    expect(byHc.get("hc-0")).toBe(ligada);
    for (const hc of ["hc-1", "hc-2", "hc-3", "hc-4"]) expect(byHc.get(hc)).toBeNull();
  });
});

describe("activityWeek", () => {
  test("sessão com atividade ligada, CrossFit solto e atividade sem kcal", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    const s = await insertSession(db, userId, workoutId, br("2026-12-08", "18:00"), br("2026-12-08", "19:00"), 20);
    await registerActivities(db, userId, [
      reg("ligada", "2026-12-08", "18:05", "18:55", { kcal: 310, type: "strengthTraining", linkSessionId: s }),
      reg("crossfit", "2026-12-09", "07:00", "07:50", { kcal: 486 }),
      reg("sem-kcal", "2026-12-09", "10:00", "10:30", { type: "walking" }),
    ]);

    const week = await activityWeek(db, userId, "2026-12-07", NOW);

    expect(week.items.map((i) => (i.kind === "session" ? `s:${i.id}` : `i:${i.type}`))).toEqual([
      "i:walking",
      "i:crossTraining",
      `s:${s}`,
    ]);
    const sessionItem = week.items[2];
    if (sessionItem.kind !== "session") throw new Error("esperava a sessão");
    expect(sessionItem.kcal).toBe(310);
    expect(sessionItem.setsDone).toBe(20);
    expect(sessionItem.linkedActivityId).not.toBeNull();
    expect(week.totals.kcal).toBe(796);
    expect(week.totals.minutes).toBe(60 + 50 + 30);
    expect(week.days).toEqual([false, true, true, false, false, false, false]);
    expect(week.kcalByDay).toEqual([0, 310, 486, 0, 0, 0, 0]);
    expect(week.firstWeek).toBe("2026-12-07");
  });

  test("semana atual compara com a passada até o mesmo dia; semana passada, com a anterior inteira", async () => {
    const db = await createTestDb();
    const { userId } = await setup(db);
    await registerActivities(db, userId, [
      reg("a", "2026-11-23", "07:00", "07:30", { kcal: 50 }),
      reg("b", "2026-11-29", "07:00", "07:30", { kcal: 70 }),
      reg("c", "2026-11-30", "07:00", "07:30", { kcal: 100 }),
      reg("d", "2026-12-02", "07:00", "07:30", { kcal: 200 }),
      reg("e", "2026-12-03", "07:00", "07:30", { kcal: 400 }),
    ]);

    const atual = await activityWeek(db, userId, "2026-12-07", NOW);
    expect(atual.previous).toEqual({ kcal: 300, minutes: 60 });
    expect(atual.prevKcalByDay).toEqual([100, 0, 200, 400, 0, 0, 0]);

    const passada = await activityWeek(db, userId, "2026-11-30", NOW);
    expect(passada.totals.kcal).toBe(700);
    expect(passada.previous).toEqual({ kcal: 120, minutes: 60 });
    expect(passada.firstWeek).toBe("2026-11-23");
  });

  test("sessão que atravessa a meia-noite conta no dia do fim", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    const s = await insertSession(db, userId, workoutId, br("2026-12-08", "23:40"), br("2026-12-09", "00:30"));

    const week = await activityWeek(db, userId, "2026-12-07", NOW);

    expect(week.items).toHaveLength(1);
    expect(week.items[0]).toMatchObject({ kind: "session", id: s, day: "2026-12-09" });
    expect(week.days).toEqual([false, false, true, false, false, false, false]);
  });

  test("unlinkActivity: a atividade volta a aparecer sozinha", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    const s = await insertSession(db, userId, workoutId, br("2026-12-08", "18:00"), br("2026-12-08", "19:00"));
    await registerActivities(db, userId, [reg("ligada", "2026-12-08", "18:05", "18:55", { kcal: 310, linkSessionId: s })]);
    const [row] = await db.select().from(activity);

    expect(await unlinkActivity(db, userId, row.id)).toBe(true);

    const week = await activityWeek(db, userId, "2026-12-07", NOW);
    expect(week.items.map((i) => i.kind).sort()).toEqual(["imported", "session"]);
    const sessionItem = week.items.find((i) => i.kind === "session");
    expect(sessionItem).toMatchObject({ kcal: null, linkedActivityId: null });
  });

  test("removeActivity de outra pessoa não apaga", async () => {
    const db = await createTestDb();
    const { userId } = await setup(db);
    await setup(db, "user-other");
    await registerActivities(db, userId, [reg("a", "2026-12-09", "07:00", "07:30")]);
    const [row] = await db.select().from(activity);

    expect(await removeActivity(db, "user-other", row.id)).toBe(false);
    expect(await removeActivity(db, userId, row.id)).toBe(true);
    expect(await db.select().from(activity)).toHaveLength(0);
  });
});

describe("parseWeekStart", () => {
  test("sem valor cai na segunda desta semana", () => {
    expect(parseWeekStart(null, NOW)).toBe("2026-12-07");
  });

  test("aceita uma segunda", () => {
    expect(parseWeekStart("2026-11-30", NOW)).toBe("2026-11-30");
  });

  test("dia que não é segunda ou data inválida é recusado", () => {
    expect(parseWeekStart("2026-12-08", NOW)).toBeNull();
    expect(parseWeekStart("2026-13-01", NOW)).toBeNull();
    expect(parseWeekStart("ontem", NOW)).toBeNull();
  });
});

describe("activityWeeks", () => {
  test("da semana atual para trás, parando na do primeiro registro", async () => {
    const db = await createTestDb();
    const { userId } = await setup(db);
    await registerActivities(db, userId, [
      reg("a", "2026-11-25", "07:00", "07:30", { kcal: 90 }),
      reg("b", "2026-12-09", "07:00", "07:30", { kcal: 200 }),
    ]);

    expect(await activityWeeks(db, userId, NOW)).toEqual([
      { start: "2026-12-07", kcal: 200, count: 1 },
      { start: "2026-11-30", kcal: 0, count: 0 },
      { start: "2026-11-23", kcal: 90, count: 1 },
    ]);
  });
});

describe("sessionWithActivity", () => {
  test("traz o nome do treino e a atividade ligada; sessão aberta não conta", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    const s = await insertSession(db, userId, workoutId, br("2026-12-08", "18:00"), br("2026-12-08", "19:00"));
    const aberta = await insertSession(db, userId, workoutId, br("2026-12-09", "11:00"), null);
    await registerActivities(db, userId, [reg("ligada", "2026-12-08", "18:05", "18:55", { kcal: 310, linkSessionId: s })]);

    const detail = await sessionWithActivity(db, userId, s);
    expect(detail?.name).toBe("Pernas");
    expect(detail?.activity).toMatchObject({ hcId: "ligada", kcal: 310, linkedSessionId: s });
    expect(await sessionWithActivity(db, userId, aberta)).toBeNull();
    expect(await sessionWithActivity(db, "user-other", s)).toBeNull();
  });
});

describe("movedOn", () => {
  test("só um CrossFit solto no dia: devolve o rótulo do tipo", async () => {
    const db = await createTestDb();
    const { userId } = await setup(db);
    await registerActivities(db, userId, [reg("a", "2026-12-09", "07:00", "07:50")]);

    expect(await movedOn(db, userId, "2026-12-09")).toEqual({ name: "CrossFit" });
    expect(await movedOn(db, userId, "2026-12-08")).toBeNull();
  });

  test("sessão e atividade no mesmo dia: vale o nome do treino", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    await insertSession(db, userId, workoutId, br("2026-12-09", "18:00"), br("2026-12-09", "19:00"));
    await registerActivities(db, userId, [reg("a", "2026-12-09", "07:00", "07:50")]);

    expect(await movedOn(db, userId, "2026-12-09")).toEqual({ name: "Pernas" });
  });

  test("atividade ligada a uma sessão de outro dia não marca o próprio dia", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    // sessão termina 23:55 do dia 8; a gravação do relógio termina 00:10 do dia 9
    const s = await insertSession(db, userId, workoutId, br("2026-12-08", "23:00"), br("2026-12-08", "23:55"));
    await registerActivities(db, userId, [
      reg("a", "2026-12-08", "23:05", "23:59", { endedAt: br("2026-12-09", "00:10").toISOString(), linkSessionId: s }),
    ]);

    expect(await movedOn(db, userId, "2026-12-09")).toBeNull();
    expect(await movedOn(db, userId, "2026-12-08")).toEqual({ name: "Pernas" });
  });
});

describe("deleteImportedActivities", () => {
  test("apaga só as da pessoa; a sessão que tinha atividade ligada continua, sem kcal", async () => {
    const db = await createTestDb();
    const { userId, workoutId } = await setup(db);
    const other = await setup(db, "user-other");
    const s = await insertSession(db, userId, workoutId, br("2026-12-08", "18:00"), br("2026-12-08", "19:00"), 3);
    await registerActivities(db, userId, [
      reg("ligada", "2026-12-08", "18:05", "18:55", { kcal: 310, linkSessionId: s }),
      reg("solta", "2026-12-09", "07:00", "07:30", { kcal: 120 }),
    ]);
    await registerActivities(db, other.userId, [reg("dela", "2026-12-09", "07:00", "07:30")]);

    await deleteImportedActivities(db, userId);

    const rows = await db.select().from(activity);
    expect(rows.map((r) => r.userId)).toEqual([other.userId]);
    const week = await activityWeek(db, userId, "2026-12-07", NOW);
    expect(week.items).toHaveLength(1);
    expect(week.items[0]).toMatchObject({ kind: "session", id: s, kcal: null, setsDone: 3 });
  });
});
