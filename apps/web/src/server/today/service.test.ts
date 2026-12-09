import { describe, expect, test } from "bun:test";

import type { ActivityRegistration } from "@/lib/api-types";
import { registerActivities } from "@/server/activity/service";

import {
  completeAppointment,
  createAppointment,
} from "@/server/health/service";
import { activateCycle, setCycleEnabled, setPillTaken } from "@/server/cycle/service";
import { addMeal } from "@/server/meals/service";
import { createMedication, markIntake } from "@/server/medications/service";
import { updateProfile } from "@/server/profile/service";
import { upsertCheckin } from "@/server/mind/service";
import { addDays, dayFor } from "@/server/shared/day";
import { createTestDb, createTestUser } from "@/server/shared/test-db";
import { addWater } from "@/server/water/service";
import { createWorkout } from "@/server/workout/service";
import { completeSession, startSession } from "@/server/workout/session";

import { getToday } from "./service";

const USER = { id: "user-test", name: "Larissa Silva" };

const brAt = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00-03:00`);
const looseActivity = (hcId: string, day: string, from = "07:00", to = "07:50"): ActivityRegistration => ({
  hcId,
  type: "crossTraining",
  startedAt: brAt(day, from).toISOString(),
  endedAt: brAt(day, to).toISOString(),
  kcal: null,
  hrAvg: null,
  hrMax: null,
  hrSamples: [],
  distanceM: null,
  steps: null,
  source: null,
  linkSessionId: null,
});

describe("getToday", () => {
  test("banco vazio: metas default, tudo zerado e convites", async () => {
    const db = await createTestDb();
    await createTestUser(db);

    const today = await getToday(db, USER, dayFor());

    expect(today.name).toBe("Larissa");
    expect(today.day).toBe(dayFor());
    expect(today.checkin.mood).toBeNull();
    expect(today.water).toEqual({
      totalMl: 0,
      goalMl: 2000,
      done: 0,
      target: 4,
    });
    expect(today.meals).toEqual({ done: 0, target: 3 });
    expect(today.meds).toEqual({ taken: 0, total: 0 });
    expect(today.workout).toEqual({ state: "none" });
    expect(today.nextAppointment).toBeNull();
  });

  test("agrega água, refeições, tomas e humor do dia", async () => {
    const db = await createTestDb();
    await createTestUser(db);

    // 500 + 1500 ml (dois registros, mas 2000 ml ≠ 2 registros — cobre soma de ml, não contagem)
    await addWater(db, USER.id, 500);
    await addWater(db, USER.id, 1500);
    await addMeal(db, USER.id, {
      type: "breakfast",
      items: [
        { name: "café", grams: null },
        { name: "pão", grams: 50 },
      ],
    });
    await upsertCheckin(db, USER.id, { mood: "good" });
    const med = await createMedication(db, USER.id, {
      name: "Vitamina D",
      times: ["09:00", "21:00"],
    });
    await markIntake(db, USER.id, {
      medicationId: med.id,
      time: "09:00",
      day: dayFor(),
    });

    const today = await getToday(db, USER, dayFor());

    expect(today.water).toEqual({
      totalMl: 2000,
      goalMl: 2000,
      done: 4,
      target: 4,
    });
    expect(today.meals).toEqual({ done: 1, target: 3 });
    expect(today.meds).toEqual({ taken: 1, total: 2 });
    expect(today.checkin.mood).toBe("good");
  });

  test("card de treino: sugerido → em andamento → concluído", async () => {
    const db = await createTestDb();
    await createTestUser(db);
    const w = await createWorkout(db, USER.id, {
      name: "Pernas",
      focuses: ["legs"],
      exercises: [
        {
          name: "Agachamento",
          targetSets: 3,
          targetReps: 10,
          restSeconds: 45,
          position: 0,
        },
      ],
    });

    const suggested = await getToday(db, USER, dayFor());
    expect(suggested.workout).toEqual({
      state: "suggested",
      id: w.id,
      name: "Pernas",
    });

    const started = await startSession(db, USER.id, w.id);
    if (typeof started === "string")
      throw new Error(`startSession falhou: ${started}`);
    const active = await getToday(db, USER, dayFor());
    expect(active.workout).toEqual({
      state: "active",
      id: w.id,
      name: "Pernas",
    });

    await completeSession(db, USER.id, started.session.id);
    const done = await getToday(db, USER, dayFor());
    expect(done.workout).toEqual({ state: "done", name: "Pernas" });
  });

  test("próxima consulta é a marcada mais próxima", async () => {
    const db = await createTestDb();
    await createTestUser(db);
    const now = new Date("2026-08-04T12:00:00.000Z");

    // Atenção: o `AppointmentInput` do serviço leva `scheduledAt: Date` (o do
    // client, em `lib/api-types.ts`, é string ISO — não confundir).
    await createAppointment(db, USER.id, {
      professional: "Dr. Paulo",
      scheduledAt: new Date("2026-08-20T17:00:00.000Z"),
    });
    await createAppointment(db, USER.id, {
      professional: "Dra. Marina",
      specialty: "Nutricionista",
      scheduledAt: new Date("2026-08-06T17:00:00.000Z"),
    });

    const today = await getToday(db, USER, dayFor(now), now);

    expect(today.nextAppointment?.professional).toBe("Dra. Marina");
    expect(today.nextAppointment?.specialty).toBe("Nutricionista");
  });

  test("retorno a agendar (sem hora marcada) também aparece como nextAppointment", async () => {
    const db = await createTestDb();
    await createTestUser(db);

    const created = await createAppointment(db, USER.id, {
      professional: "Dr. Paulo",
      scheduledAt: new Date("2026-07-01T17:00:00.000Z"),
    });
    if (created === "missing_schedule")
      throw new Error("fixture inválida: falta scheduledAt");
    // followUpMonths: 0 → suggestedAt fica no instante da conclusão, sempre
    // dentro da janela de 30 dias do serviço, sem depender do dia em que o teste roda.
    const result = await completeAppointment(db, USER.id, created.id, {
      needsReturn: true,
      followUpMonths: 0,
    });
    if (!result?.followUp)
      throw new Error("completeAppointment não criou o retorno");

    const today = await getToday(db, USER, dayFor());

    expect(today.nextAppointment?.status).toBe("to_schedule");
    expect(today.nextAppointment?.suggestedAt).not.toBeNull();
  });

  test("sem nome na sessão, name fica null", async () => {
    const db = await createTestDb();
    await createTestUser(db);

    const today = await getToday(db, { id: "user-test", name: null }, dayFor());

    expect(today.name).toBeNull();
  });

  test("porção configurada muda done/target sem mexer nos ml", async () => {
    const db = await createTestDb();
    await createTestUser(db);
    await getToday(db, USER, dayFor()); // cria profile e metas default
    await updateProfile(db, USER.id, { waterPortionMl: 750 });
    await addWater(db, USER.id, 1500);

    const today = await getToday(db, USER, dayFor());

    // 2000 ml de meta em porções de 750 → 3 porções (arredondado), 2 feitas.
    expect(today.water).toEqual({
      totalMl: 1500,
      goalMl: 2000,
      done: 2,
      target: 3,
    });
  });

  describe("pílula do ciclo em meds", () => {
    const PILL = {
      kind: "pill",
      activeDays: 21,
      pauseEvery: 4,
      pillTime: "21:00",
      currentUnitStart: "2026-10-22",
      currentUnit: 3,
    } as const;

    async function withPill() {
      const db = await createTestDb();
      await createTestUser(db);
      await activateCycle(db, USER.id, PILL, "2026-11-05");
      return db;
    }

    test("ativa e não tomada conta no total", async () => {
      const db = await withPill();
      expect((await getToday(db, USER, "2026-11-05")).meds).toEqual({ taken: 0, total: 1 });
    });

    test("tomada conta nos dois", async () => {
      const db = await withPill();
      await setPillTaken(db, USER.id, "2026-11-05", true);
      expect((await getToday(db, USER, "2026-11-05")).meds).toEqual({ taken: 1, total: 1 });
    });

    test("na pausa não conta", async () => {
      const db = await withPill();
      expect((await getToday(db, USER, "2026-12-05")).meds).toEqual({ taken: 0, total: 0 });
    });

    test("soma com os remédios do dia", async () => {
      const db = await createTestDb();
      await createTestUser(db);
      const today = dayFor();
      await activateCycle(db, USER.id, { ...PILL, currentUnitStart: addDays(today, -3), currentUnit: 1 }, today);
      const med = await createMedication(db, USER.id, { name: "Vitamina D", times: ["09:00", "21:00"] });
      await markIntake(db, USER.id, { medicationId: med.id, time: "09:00", day: today });
      expect((await getToday(db, USER, today)).meds).toEqual({ taken: 1, total: 3 });

      await setPillTaken(db, USER.id, today, true);
      expect((await getToday(db, USER, today)).meds).toEqual({ taken: 2, total: 3 });
    });

    test("ciclo desativado não conta", async () => {
      const db = await withPill();
      await setCycleEnabled(db, USER.id, false);
      expect((await getToday(db, USER, "2026-11-05")).meds).toEqual({ taken: 0, total: 0 });
    });
  });
});

describe("getToday com atividade do Health Connect", () => {
  test("só uma atividade solta hoje: treino feito com o nome do tipo", async () => {
    const db = await createTestDb();
    await createTestUser(db);
    const now = brAt("2026-12-09", "12:00");
    await registerActivities(db, USER.id, [looseActivity("a", "2026-12-09")]);

    const today = await getToday(db, USER, "2026-12-09", now);

    expect(today.workout).toEqual({ state: "done", name: "CrossFit" });
  });
});
