import { describe, expect, it } from "bun:test";

import type { IntakeSlot, Meal } from "@/lib/api-types";

import { buildTimeline } from "./timeline";

function slot(over: Partial<IntakeSlot> = {}): IntakeSlot {
  return {
    medicationId: "m1",
    name: "Losartana",
    doseAmount: 50,
    doseUnit: "mg",
    stock: null,
    time: "08:00",
    taken: false,
    ...over,
  };
}

function meal(over: Partial<Meal> = {}): Meal {
  return {
    id: "meal1",
    type: "lunch",
    items: [{ name: "Arroz", grams: 150 }, { name: "Feijão", grams: null }],
    day: "2026-12-07",
    createdAt: "2026-12-07T15:40:00.000Z",
    ...over,
  };
}

const empty = { intakes: [], pill: null, meals: [], pendingTypes: [], now: "10:00" };

describe("buildTimeline", () => {
  it("ordena por horário", () => {
    const items = buildTimeline({
      ...empty,
      intakes: [slot({ medicationId: "b", time: "18:00" }), slot({ medicationId: "a", time: "07:00" })],
      pill: { time: "22:00", taken: false, label: "cartela 2, dia 14" },
      meals: [meal({ createdAt: "2026-12-07T12:30:00.000Z" })], // 09:30 BR
      pendingTypes: ["lunch"],
    });
    expect(items.map((i) => i.time)).toEqual(["07:00", "09:30", "12:00", "18:00", "22:00"]);
  });

  it("remédio não tomado antes de agora fica atrasado", () => {
    const [late, taken, future] = buildTimeline({
      ...empty,
      now: "10:00",
      intakes: [
        slot({ medicationId: "a", time: "08:00" }),
        slot({ medicationId: "b", time: "09:00", taken: true }),
        slot({ medicationId: "c", time: "12:00" }),
      ],
    });
    expect(late.status).toBe("late");
    expect(late.subtitle).toBe("50 mg · atrasado");
    expect(taken.status).toBe("done");
    expect(taken.subtitle).toBe("50 mg");
    expect(future.status).not.toBe("late");
  });

  it("refeição pendente nunca fica atrasada e usa o horário de referência", () => {
    const items = buildTimeline({ ...empty, now: "23:00", pendingTypes: ["breakfast", "dinner"] });
    expect(items.map((i) => [i.time, i.title, i.subtitle])).toEqual([
      ["08:00", "Café", "ainda não registrado"],
      ["20:00", "Jantar", "ainda não registrado"],
    ]);
    expect(items.some((i) => i.status === "late")).toBe(false);
    expect(items[0].mealType).toBe("breakfast");
  });

  it("lanche pendente não entra", () => {
    const items = buildTimeline({ ...empty, pendingTypes: ["snack"] });
    expect(items).toEqual([]);
  });

  it("refeição feita usa o horário do createdAt no fuso BR", () => {
    const [item] = buildTimeline({
      ...empty,
      meals: [meal({ createdAt: "2026-12-08T02:15:00.000Z" })], // 23:15 do dia 7 em BR
    });
    expect(item).toMatchObject({
      time: "23:15",
      kind: "meal",
      title: "Almoço",
      subtitle: "Arroz 150 g · Feijão",
      status: "done",
    });
  });

  it("primeiro item a fazer vira agora", () => {
    const items = buildTimeline({
      ...empty,
      now: "10:00",
      intakes: [slot({ medicationId: "a", time: "08:00" }), slot({ medicationId: "b", time: "14:00" })],
      pendingTypes: ["lunch", "dinner"],
    });
    expect(items.map((i) => i.status)).toEqual(["late", "now", "todo", "todo"]);
    expect(items[1].mealType).toBe("lunch");
  });

  it("pílula entra com o label", () => {
    const [item] = buildTimeline({
      ...empty,
      now: "08:00",
      pill: { time: "22:00", taken: false, label: "cartela 2, dia 14" },
    });
    expect(item).toMatchObject({
      time: "22:00",
      kind: "pill",
      title: "Pílula",
      subtitle: "cartela 2, dia 14",
      status: "now",
    });
  });
});
