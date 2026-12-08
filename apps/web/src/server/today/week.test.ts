import { describe, expect, test } from "bun:test";

import { progressCount } from "@/lib/progress";
import { addMeal } from "@/server/meals/service";
import { createMedication, markIntake } from "@/server/medications/service";
import { dayFor } from "@/server/shared/day";
import { createTestDb, createTestUser } from "@/server/shared/test-db";
import { addWater } from "@/server/water/service";

import { getToday } from "./service";
import { weekProgress } from "./week";

const USER = { id: "user-test", name: "Larissa Silva" };

describe("weekProgress", () => {
  test("7 dias, de segunda a domingo", async () => {
    const db = await createTestDb();
    await createTestUser(db);
    const now = new Date("2026-08-12T15:00:00.000Z"); // quarta

    const days = await weekProgress(db, USER.id, now);

    expect(days.map((d) => d.day)).toEqual([
      "2026-08-10",
      "2026-08-11",
      "2026-08-12",
      "2026-08-13",
      "2026-08-14",
      "2026-08-15",
      "2026-08-16",
    ]);
  });

  test("dias depois de hoje vêm future: true", async () => {
    const db = await createTestDb();
    await createTestUser(db);
    const now = new Date("2026-08-12T15:00:00.000Z");

    const days = await weekProgress(db, USER.id, now);

    expect(days.slice(0, 3).every((d) => !d.future && d.total > 0)).toBe(true);
    expect(days.slice(3)).toEqual(
      ["2026-08-13", "2026-08-14", "2026-08-15", "2026-08-16"].map((day) => ({
        day,
        done: 0,
        total: 0,
        future: true,
      })),
    );
  });

  test("dia de hoje bate com o getToday", async () => {
    const db = await createTestDb();
    await createTestUser(db);
    await addWater(db, USER.id, 1000);
    await addMeal(db, USER.id, {
      type: "breakfast",
      items: [{ name: "café", grams: null }],
    });
    const med = await createMedication(db, USER.id, {
      name: "Vitamina D",
      times: ["09:00", "21:00"],
    });
    await markIntake(db, USER.id, {
      medicationId: med.id,
      time: "09:00",
      day: dayFor(),
    });

    const now = new Date();
    const today = await getToday(db, USER, dayFor(now), now);
    const expected = progressCount({
      water: { done: today.water.done, target: today.water.target },
      meals: today.meals,
      meds: today.meds,
      workout: {
        has: today.workout.state !== "none",
        done: today.workout.state === "done",
      },
    });
    expect(expected.done).toBeGreaterThan(0);

    const days = await weekProgress(db, USER.id, now);
    const row = days.find((d) => d.day === dayFor(now));

    expect(row).toMatchObject({ ...expected, future: false });
  });
});
