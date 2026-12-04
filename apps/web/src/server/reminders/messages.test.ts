import { describe, expect, test } from "bun:test";

import { notificationFor } from "./messages";
import type { DueSlot } from "./slots";

const slot = (over: Partial<DueSlot>): DueSlot => ({
  reminderId: "r",
  type: "pill",
  day: "2026-07-06",
  slot: "21:00",
  refId: "",
  action: "send",
  ...over,
});

describe("lembretes do ciclo", () => {
  test("pílula usa o rótulo do comprimido e abre o Ciclo", () => {
    expect(notificationFor(slot({ type: "pill", label: "comprimido 15 de 21" }))).toMatchObject({
      title: "Hora da pílula",
      body: "comprimido 15 de 21",
      url: "/ciclo",
    });
  });

  test("ciclo chegando fala de menstruação no modo natural", () => {
    expect(notificationFor(slot({ type: "cycle_soon", soonKind: "period" }))).toMatchObject({
      title: "Sua menstruação deve vir em ~2 dias",
      url: "/ciclo",
    });
  });

  test("ciclo chegando fala de pausa em método com cartela", () => {
    expect(notificationFor(slot({ type: "cycle_soon", soonKind: "pause" }))).toMatchObject({
      title: "Sua pausa começa em 2 dias",
      url: "/ciclo",
    });
  });

  test("ainda menstruada pede o registro de hoje", () => {
    expect(notificationFor(slot({ type: "period_check" }))).toMatchObject({
      title: "Ainda menstruada?",
      body: "Registre como está hoje",
      url: "/ciclo",
    });
  });
});

describe("estoque de remédio", () => {
  test("diz quantas doses restam e abre a Saúde", () => {
    expect(
      notificationFor(slot({ type: "meds", refId: "stock:m1", label: "Vitamina D", count: 4 })),
    ).toEqual({
      title: "Estoque acabando",
      body: "Vitamina D: restam 4 doses. Hora de repor.",
      url: "/saude",
      tag: "stock:m1",
    });
  });

  test("uma dose no singular; zerado avisa que acabou", () => {
    expect(notificationFor(slot({ type: "meds", refId: "stock:m1", label: "Vitamina D", count: 1 })).body).toBe(
      "Vitamina D: resta 1 dose. Hora de repor.",
    );
    expect(notificationFor(slot({ type: "meds", refId: "stock:m1", label: "Vitamina D", count: 0 })).body).toBe(
      "Acabou o estoque de Vitamina D.",
    );
  });

  test("hora do remédio continua igual", () => {
    expect(notificationFor(slot({ type: "meds", count: 2 })).title).toBe("Hora do remédio");
  });
});

describe("estoque com menos de 1 dose", () => {
  test("sobra fração de dose: não diz que acabou", () => {
    expect(notificationFor(slot({ type: "meds", refId: "stock:m1", label: "Vitamina D", count: 0.5 })).body).toBe(
      "Vitamina D: resta menos de 1 dose. Hora de repor.",
    );
  });
  test("2,5 doses arredonda para baixo", () => {
    expect(notificationFor(slot({ type: "meds", refId: "stock:m1", label: "Vitamina D", count: 2.5 })).body).toBe(
      "Vitamina D: restam 2 doses. Hora de repor.",
    );
  });
});
