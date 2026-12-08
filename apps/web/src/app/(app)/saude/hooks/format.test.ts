import { describe, expect, test } from "bun:test";

import {
  addMonthsIso,
  buyByLabel,
  daysLeftLabel,
  buildAppointmentInput,
  combineDateTime,
  byCompletedDesc,
  dayMonth,
  examStatusTone,
  frequencyLabel,
  hourLabel,
  monthShort,
  relativeDays,
  sortByWhen,
  stockForecast,
  stockRows,
  tempId,
  weekdayDay,
} from "./format";
import type { Medication } from "@/lib/api-types";

const NOW = new Date("2026-07-16T12:00:00");

describe("relativeDays", () => {
  test("hoje", () => {
    expect(relativeDays("2026-07-16T20:00:00", NOW)).toBe("hoje");
  });
  test("passado vira hoje (não negativo)", () => {
    expect(relativeDays("2026-07-10T20:00:00", NOW)).toBe("hoje");
  });
  test("amanhã", () => {
    expect(relativeDays("2026-07-17T09:00:00", NOW)).toBe("amanhã");
  });
  test("em N dias", () => {
    expect(relativeDays("2026-07-19T09:00:00", NOW)).toBe("em 3 dias");
  });
  test("em N semanas a partir de 14 dias", () => {
    expect(relativeDays("2026-08-06T09:00:00", NOW)).toBe("em 3 semanas");
  });
  test("fronteira: 13 dias ainda é 'em N dias'", () => {
    expect(relativeDays("2026-07-29T09:00:00", NOW)).toBe("em 13 dias");
  });
  test("fronteira: 14 dias já vira 'em N semanas'", () => {
    expect(relativeDays("2026-07-30T09:00:00", NOW)).toBe("em 2 semanas");
  });
});

test("monthShort", () => {
  expect(monthShort("2026-07-16T00:00:00")).toBe("jul");
  expect(monthShort("2026-01-02T00:00:00")).toBe("jan");
});

test("weekdayDay", () => {
  // 2026-07-16 é quinta
  expect(weekdayDay("2026-07-16T00:00:00")).toBe("qui, 16");
});

test("hourLabel", () => {
  expect(hourLabel("2026-07-16T14:00:00")).toBe("14h");
  expect(hourLabel("2026-07-16T14:30:00")).toBe("14h30");
});

test("dayMonth", () => {
  expect(dayMonth("2026-07-05T00:00:00")).toBe("05/07");
});

test("frequencyLabel", () => {
  expect(frequencyLabel(["09:00"])).toBe("1x ao dia · 09:00");
  expect(frequencyLabel(["08:00", "20:00"])).toBe("2x ao dia · 08:00, 20:00");
});

test("examStatusTone", () => {
  expect(examStatusTone("to_schedule")).toBe("text-coral");
  expect(examStatusTone("scheduled")).toBe("text-lilac-deep");
  expect(examStatusTone("awaiting_result")).toBe("text-green-deep");
  expect(examStatusTone("completed")).toBe("text-ink-read");
});

test("sortByWhen: to_schedule (null scheduledAt) vai pro fim, usa suggestedAt", () => {
  const items = [
    { id: "a", scheduledAt: null, suggestedAt: "2026-08-01T00:00:00" },
    { id: "b", scheduledAt: "2026-07-20T00:00:00", suggestedAt: null },
    { id: "c", scheduledAt: "2026-07-18T00:00:00", suggestedAt: null },
  ];
  expect(sortByWhen(items).map((x) => x.id)).toEqual(["c", "b", "a"]);
});

test("sortByWhen: dois itens sem data não quebram a ordem (fim, estável)", () => {
  const items = [
    { id: "a", scheduledAt: null, suggestedAt: null },
    { id: "b", scheduledAt: "2026-07-18T00:00:00", suggestedAt: null },
    { id: "c", scheduledAt: null, suggestedAt: null },
  ];
  expect(sortByWhen(items).map((x) => x.id)).toEqual(["b", "a", "c"]);
});

test("tempId: prefixo 'temp-' e único entre chamadas consecutivas", () => {
  const first = tempId();
  const second = tempId();
  expect(first).toMatch(/^temp-/);
  expect(second).toMatch(/^temp-/);
  expect(first).not.toBe(second);
});

test("byCompletedDesc: mais recente primeiro", () => {
  const items = [
    { id: "a", completedAt: "2026-07-01T00:00:00" },
    { id: "b", completedAt: "2026-07-10T00:00:00" },
    { id: "c", completedAt: null },
  ];
  expect(byCompletedDesc(items).map((x) => x.id)).toEqual(["b", "a", "c"]);
});

test("addMonthsIso: soma meses ao instante e devolve ISO", () => {
  expect(addMonthsIso(3, new Date("2026-09-29T12:00:00-03:00"))).toStartWith(
    "2026-12-29",
  );
});

describe("buildAppointmentInput", () => {
  const now = new Date("2026-09-29T12:00:00-03:00");
  const base = {
    professional: " Dra. Marina ",
    specialty: " Derma ",
    location: " Clínica X ",
    remindDayBefore: true,
    hour: "14",
    minute: "30",
    currentSuggestedAt: "2026-12-01T12:00:00.000Z",
  };

  test("a agendar com prazo em meses: sem horário, local nem lembrete", () => {
    expect(buildAppointmentInput({ ...base, status: "to_schedule", due: 3 }, now)).toEqual({
      professional: "Dra. Marina",
      specialty: "Derma",
      status: "to_schedule",
      scheduledAt: null,
      suggestedAt: addMonthsIso(3, now),
    });
  });

  test("a agendar mantém ou limpa o prazo atual", () => {
    expect(buildAppointmentInput({ ...base, status: "to_schedule", due: "keep" }, now)?.suggestedAt).toBe(
      base.currentSuggestedAt,
    );
    expect(buildAppointmentInput({ ...base, status: "to_schedule", due: null }, now)?.suggestedAt).toBeNull();
  });

  test("agendada exige data e leva local e lembrete", () => {
    expect(buildAppointmentInput({ ...base, status: "scheduled", due: null }, now)).toBeNull();
    const date = new Date("2026-10-05T00:00:00-03:00");
    const input = buildAppointmentInput({ ...base, status: "scheduled", due: null, date }, now);
    expect(input).toMatchObject({
      status: "scheduled",
      location: "Clínica X",
      remindDayBefore: true,
      suggestedAt: base.currentSuggestedAt,
    });
    expect(input?.scheduledAt).toBe(combineDateTime(date, "14", "30"));
  });
});

const TODAY = "2026-12-07";
const med = (over: Partial<Medication>): Medication => ({
  id: "m",
  name: "Losartana 50mg",
  doseAmount: 1,
  doseUnit: "comp",
  stock: 28,
  times: ["08:00", "20:00"],
  active: true,
  ...over,
});

describe("stockForecast", () => {
  test("28 comp, 1 por dose, 2 horários → 14 dias, compre até 18/12", () => {
    expect(stockForecast(med({}), TODAY)).toEqual({
      kind: "ok",
      daysLeft: 14,
      perDay: 2,
      buyBy: "2026-12-18",
      ratio: 14 / 30,
    });
  });
  test("sem estoque cadastrado", () => {
    expect(stockForecast(med({ stock: null }), TODAY)).toEqual({ kind: "none" });
  });
  test("sem horários", () => {
    expect(stockForecast(med({ times: [] }), TODAY)).toEqual({ kind: "none" });
  });
  test("estoque 0", () => {
    expect(stockForecast(med({ stock: 0 }), TODAY)).toEqual({ kind: "empty" });
  });
  test("dose fracionada: 3 comp de 0,5 em 2 horários → 3 dias, compre até hoje", () => {
    expect(stockForecast(med({ stock: 3, doseAmount: 0.5 }), TODAY)).toEqual({
      kind: "ok",
      daysLeft: 3,
      perDay: 2,
      buyBy: TODAY,
      ratio: 0.1,
    });
  });
  test("barra limitada a 1 acima de 30 dias", () => {
    const f = stockForecast(med({ stock: 120, times: ["08:00"] }), TODAY);
    expect(f).toMatchObject({ kind: "ok", daysLeft: 120, ratio: 1 });
  });
});

describe("stockRows", () => {
  test("menos dias primeiro; sem estoque antes, não cadastrado por último", () => {
    const rows = stockRows(
      [
        med({ id: "a", stock: 60 }),
        med({ id: "n", stock: null }),
        med({ id: "b", stock: 10 }),
        med({ id: "z", stock: 0 }),
      ],
      TODAY,
    );
    expect(rows.map((r) => r.med.id)).toEqual(["z", "b", "a", "n"]);
  });
});

describe("buyByLabel", () => {
  test("dd/mmm", () => {
    expect(buyByLabel("2026-12-18")).toBe("18/dez");
    expect(buyByLabel("2027-01-05")).toBe("5/jan");
  });
});

describe("daysLeftLabel", () => {
  test("0 → hoje", () => expect(daysLeftLabel(0)).toBe("acaba hoje"));
  test("1 → singular", () => expect(daysLeftLabel(1)).toBe("acaba em ~1 dia"));
  test("14 → plural", () => expect(daysLeftLabel(14)).toBe("acaba em ~14 dias"));
});
