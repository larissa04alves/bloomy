import { describe, expect, test } from "bun:test";

import { waterLog } from "@bloomy/db/schema/body";

import { createTestDb, createTestUser } from "@/server/shared/test-db";

import { waterWeek } from "./service";

const USER_ID = "user-test";
const NOW = new Date("2026-08-12T15:00:00.000Z"); // quarta

describe("waterWeek", () => {
  test("7 dias de segunda a domingo, com a soma de cada dia e 0 sem registro", async () => {
    const db = await createTestDb();
    await createTestUser(db);
    await createTestUser(db, "other-user");
    await db.insert(waterLog).values([
      { userId: "other-user", ml: 800, day: "2026-08-10" }, // outro usuário
      { userId: USER_ID, ml: 500, day: "2026-08-10" },
      { userId: USER_ID, ml: 750, day: "2026-08-10" },
      { userId: USER_ID, ml: 300, day: "2026-08-12" },
      { userId: USER_ID, ml: 999, day: "2026-08-17" }, // outra semana
    ]);

    const days = await waterWeek(db, USER_ID, NOW);

    expect(days).toEqual([
      { day: "2026-08-10", totalMl: 1250 },
      { day: "2026-08-11", totalMl: 0 },
      { day: "2026-08-12", totalMl: 300 },
      { day: "2026-08-13", totalMl: 0 },
      { day: "2026-08-14", totalMl: 0 },
      { day: "2026-08-15", totalMl: 0 },
      { day: "2026-08-16", totalMl: 0 },
    ]);
  });
});
