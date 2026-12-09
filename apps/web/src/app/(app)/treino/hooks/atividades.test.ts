import { describe, expect, test } from "bun:test";

import type { ActivityItem, ActivityWeek } from "@/lib/api-types";

import {
  comparedTo,
  tabletSelection,
  detailSubtitle,
  exerciseSummary,
  formatMinutes,
  groupByDay,
  hrPath,
  itemDetail,
  kcalOn,
  mostPracticed,
  pace,
  variation,
  weekLabel,
} from "./atividades";

const TODAY = "2026-12-09"; // quarta

const session = (day: string, over: Partial<Extract<ActivityItem, { kind: "session" }>> = {}): ActivityItem => ({
  kind: "session",
  id: `s-${day}`,
  day,
  name: "Superiores",
  startedAt: `${day}T22:05:00.000Z`,
  endedAt: `${day}T22:53:00.000Z`,
  setsDone: 18,
  kcal: null,
  linkedActivityId: null,
  ...over,
});

const imported = (day: string, type: string, over: Partial<Extract<ActivityItem, { kind: "imported" }>> = {}): ActivityItem => ({
  kind: "imported",
  id: `i-${day}-${type}`,
  day,
  type,
  startedAt: `${day}T21:10:00.000Z`,
  endedAt: `${day}T22:02:00.000Z`,
  kcal: 486,
  source: "Samsung Health",
  ...over,
});

describe("weekLabel", () => {
  test("semana atual no mesmo mês", () => {
    expect(weekLabel("2026-12-07", TODAY)).toEqual({ range: "7 – 13 dez", relative: "Esta semana" });
  });

  test("semana passada atravessando o mês", () => {
    expect(weekLabel("2026-11-30", TODAY)).toEqual({ range: "30 nov – 6 dez", relative: "Semana passada" });
  });

  test("semanas mais antigas contam quantas", () => {
    expect(weekLabel("2026-11-16", TODAY).relative).toBe("Há 3 semanas");
  });
});

describe("groupByDay", () => {
  test("rótulos Hoje, Ontem e dia da semana, na ordem dos itens", () => {
    const groups = groupByDay(
      [imported("2026-12-09", "crossTraining"), session("2026-12-08"), imported("2026-12-08", "walking"), session("2026-12-07")],
      TODAY,
    );
    expect(groups.map((g) => [g.label, g.items.length])).toEqual([
      ["Hoje", 1],
      ["Ontem", 2],
      ["Seg, 7", 1],
    ]);
  });
});

describe("variation", () => {
  test("kcal a mais", () => {
    expect(variation(964, 678, "kcal")).toEqual({ dir: "up", text: "286 kcal a mais" });
  });

  test("tempo a menos em horas", () => {
    expect(variation(100, 160, "min")).toEqual({ dir: "down", text: "1h a menos" });
  });

  test("iguais", () => {
    expect(variation(50, 50, "kcal")).toEqual({ dir: "same", text: "igual à semana passada" });
  });
});

describe("mostPracticed", () => {
  test("sessões do Bloomy contam como Musculação", () => {
    expect(
      mostPracticed([
        session("2026-12-08"),
        session("2026-12-07"),
        imported("2026-12-06", "strengthTraining"),
        imported("2026-12-09", "crossTraining"),
      ]),
    ).toEqual([
      { label: "Musculação", count: 3 },
      { label: "CrossFit", count: 1 },
    ]);
  });
});

describe("kcalOn", () => {
  test("kcal do dia pela posição na semana", () => {
    const week = { start: "2026-12-07", kcalByDay: [0, 310, 486, 0, 0, 0, 0] } as ActivityWeek;
    expect(kcalOn(week, "2026-12-09")).toBe(486);
    expect(kcalOn(week, "2026-12-20")).toBe(0);
  });
});

describe("formatMinutes", () => {
  test("minutos e horas", () => {
    expect(formatMinutes(52)).toBe("52 min");
    expect(formatMinutes(60)).toBe("1h");
    expect(formatMinutes(157)).toBe("2h 37min");
  });
});

describe("itemDetail", () => {
  test("atividade: duração e kcal; sem kcal, só a duração", () => {
    expect(itemDetail(imported("2026-12-09", "crossTraining"))).toBe("52 min · 486 kcal");
    expect(itemDetail(imported("2026-12-09", "walking", { kcal: null }))).toBe("52 min");
  });

  test("sessão: duração, séries e kcal da atividade ligada", () => {
    expect(itemDetail(session("2026-12-08"))).toBe("48 min · 18 séries");
    expect(itemDetail(session("2026-12-08", { kcal: 310 }))).toBe("48 min · 18 séries · 310 kcal");
  });
});

describe("detailSubtitle", () => {
  test("dia e intervalo no fuso BR", () => {
    expect(detailSubtitle("2026-12-09", "2026-12-09T21:10:00.000Z", "2026-12-09T22:02:00.000Z", TODAY)).toBe(
      "Hoje · 18:10 – 19:02",
    );
    expect(detailSubtitle("2026-12-07", "2026-12-07T22:00:00.000Z", "2026-12-07T22:57:00.000Z", TODAY)).toBe(
      "Seg, 7 · 19:00 – 19:57",
    );
  });
});

describe("exerciseSummary", () => {
  test("séries feitas × reps · carga da primeira feita", () => {
    const sets = [
      { done: true, reps: 10, load: 30 },
      { done: true, reps: 10, load: 30 },
      { done: false, reps: 10, load: 30 },
    ];
    expect(exerciseSummary(sets)).toBe("2 × 10 · 30 kg");
    expect(exerciseSummary([{ done: true, reps: 12, load: 7.5 }])).toBe("1 × 12 · 7,5 kg");
    expect(exerciseSummary([{ done: true, reps: 15, load: null }])).toBe("1 × 15");
    expect(exerciseSummary([{ done: false, reps: 15, load: null }])).toBeNull();
  });
});

describe("pace", () => {
  test("minutos por km", () => {
    expect(pace(41 * 60 * 1000 + 3000, 5200)).toBe("7'53\"");
  });
});

describe("hrPath", () => {
  test("menos de dois pontos não desenha", () => {
    expect(hrPath([120], 300, 70)).toBeNull();
  });

  test("começa na esquerda e termina na direita", () => {
    const d = hrPath([100, 150, 120], 300, 70)!;
    expect(d.startsWith("M0,")).toBe(true);
    expect(d).toContain("300,");
  });
});

describe("comparedTo", () => {
  test("semana atual compara até o mesmo dia da semana passada", () => {
    expect(comparedTo("2026-12-07", "2026-12-09")).toBe("até quarta passada");
    expect(comparedTo("2026-12-07", "2026-12-12")).toBe("até sábado passado");
    expect(comparedTo("2026-12-07", "2026-12-13")).toBe("até domingo passado");
  });

  test("semana passada inteira compara com a anterior", () => {
    expect(comparedTo("2026-11-30", "2026-12-09")).toBe("a semana anterior");
  });
});

describe("tabletSelection (detalhe em coluna no tablet)", () => {
  const item = (id: string) => ({ id }) as ActivityItem;
  const week = (...ids: string[]) => ({ items: ids.map(item) }) as ActivityWeek;

  test("sem seleção, abre a mais recente", () => {
    expect(tabletSelection(week("a", "b"), null, false)).toEqual({ action: "open", item: item("a") });
  });

  test("seleção que ainda está na semana fica", () => {
    expect(tabletSelection(week("a", "b"), "b", false)).toEqual({ action: "none" });
  });

  test("semana vazia fecha o detalhe", () => {
    expect(tabletSelection(week(), "a", false)).toEqual({ action: "close" });
  });

  test("depois de remover, a semana velha ainda carregando não reabre a apagada", () => {
    expect(tabletSelection(week("apagada", "b"), null, true)).toEqual({ action: "none" });
  });
});
