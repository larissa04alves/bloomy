import { describe, expect, it } from "bun:test";

import {
  formatMealItems,
  toMealItems,
  waterLevel,
  waterBarLabel,
  waterShortcuts,
  waterWeekLabel,
} from "./format";

describe("waterLevel", () => {
  it("é a fração da meta já bebida", () => {
    expect(waterLevel(600, 1500)).toBeCloseTo(0.4);
  });
  it("para em cheia quando passa da meta", () => {
    expect(waterLevel(2100, 1500)).toBe(1);
  });
  it("dia zerado ou meta inválida ficam vazios", () => {
    expect(waterLevel(0, 1500)).toBe(0);
    expect(waterLevel(500, 0)).toBe(0);
  });
});

describe("waterShortcuts", () => {
  it("oferece os tamanhos comuns até 1 L, em ordem", () => {
    expect(waterShortcuts(500)).toEqual([200, 250, 500, 750, 1000]);
  });
  it("não repete o chip quando a porção da meta já é um preset", () => {
    expect(waterShortcuts(750)).toEqual([200, 250, 500, 750, 1000]);
  });
  it("insere a porção da meta fora dos presets, na ordem", () => {
    expect(waterShortcuts(1200)).toEqual([200, 250, 500, 750, 1000, 1200]);
    expect(waterShortcuts(300)).toEqual([200, 250, 300, 500, 750, 1000]);
  });
  it("ignora porção zerada", () => {
    expect(waterShortcuts(0)).toEqual([200, 250, 500, 750, 1000]);
  });
});

describe("formatMealItems", () => {
  it("junta os itens com · e mostra gramas só quando há", () => {
    expect(
      formatMealItems([
        { name: "Arroz", grams: 150 },
        { name: "Feijão", grams: null },
        { name: "Frango grelhado", grams: 120 },
      ]),
    ).toBe("Arroz 150 g · Feijão · Frango grelhado 120 g");
  });
});

describe("toMealItems", () => {
  it("apara nomes, descarta linha sem nome e trata gramas vazia ou zero como sem gramas", () => {
    expect(
      toMealItems([
        { name: " Arroz ", grams: "150" },
        { name: "", grams: "80" },
        { name: "Feijão", grams: "" },
        { name: "Ovo", grams: "0" },
      ]),
    ).toEqual([
      { name: "Arroz", grams: 150 },
      { name: "Feijão", grams: null },
      { name: "Ovo", grams: null },
    ]);
  });
});

describe("waterWeekLabel", () => {
  const days = [
    { day: "2026-08-10", totalMl: 2000 },
    { day: "2026-08-11", totalMl: 1750 },
    { day: "2026-08-12", totalMl: 2250 },
    { day: "2026-08-13", totalMl: 0 },
    { day: "2026-08-14", totalMl: 0 },
    { day: "2026-08-15", totalMl: 0 },
    { day: "2026-08-16", totalMl: 0 },
  ];

  it("no meio da semana conta só os dias até hoje, com a média arredondada sobre eles", () => {
    // 3 dias: 2 batem a meta de 2000; média 6000/3 = 2000
    expect(waterWeekLabel(days, 2000, "2026-08-12")).toBe("Meta batida em 2 de 3 dias · média 2000 ml");
    // 2 dias: 3750/2 = 1875
    expect(waterWeekLabel(days, 2000, "2026-08-11")).toBe("Meta batida em 1 de 2 dias · média 1875 ml");
  });
  it("arredonda a média", () => {
    const d = [
      { day: "2026-08-10", totalMl: 1000 },
      { day: "2026-08-11", totalMl: 1000 },
      { day: "2026-08-12", totalMl: 1001 },
    ];
    expect(waterWeekLabel(d, 2000, "2026-08-12")).toBe("Meta batida em 0 de 3 dias · média 1000 ml");
  });
});

describe("waterBarLabel", () => {
  it("diz o dia da semana e os ml", () => {
    expect(waterBarLabel("2026-08-10", 1250)).toBe("Segunda-feira, 1250 ml");
    expect(waterBarLabel("2026-08-16", 0)).toBe("Domingo, 0 ml");
  });
});
