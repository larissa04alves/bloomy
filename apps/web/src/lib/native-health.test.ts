import { describe, expect, test } from "bun:test";

import type { Workout } from "@capgo/capacitor-health";

import { reduceSamples, toHealthActivityInput } from "./native-health";

const workout = (over: Partial<Workout> = {}): Workout => ({
  workoutType: "crossTraining",
  duration: 3000,
  startDate: "2026-12-09T21:00:00.000Z",
  endDate: "2026-12-09T21:50:00.000Z",
  sourceName: "Samsung Health",
  platformId: "hc-1",
  ...over,
});

describe("toHealthActivityInput", () => {
  test("usa o totalEnergyBurned arredondado", () => {
    const a = toHealthActivityInput(workout({ totalEnergyBurned: 486.4 }), [], 310.2);
    expect(a.kcal).toBe(486);
  });

  test("sem totalEnergyBurned cai nas calorias somadas na janela", () => {
    expect(toHealthActivityInput(workout(), [], 310.2).kcal).toBe(310);
  });

  test("sem nenhuma das duas fontes, kcal é null", () => {
    expect(toHealthActivityInput(workout(), [], null).kcal).toBeNull();
  });

  test("FC média e máxima arredondadas da lista", () => {
    const a = toHealthActivityInput(workout(), [120, 141, 150.6], null);
    expect(a.hrAvg).toBe(137);
    expect(a.hrMax).toBe(151);
    expect(a.hrSamples).toEqual([120, 141, 151]);
  });

  test("sem amostras de FC, média e máxima são null", () => {
    const a = toHealthActivityInput(workout(), [], null);
    expect(a.hrAvg).toBeNull();
    expect(a.hrMax).toBeNull();
    expect(a.hrSamples).toEqual([]);
  });

  test("copia id, tipo, horários, distância e origem", () => {
    const a = toHealthActivityInput(workout({ totalDistance: 5230.5 }), [], null, 4100);
    expect(a).toMatchObject({
      hcId: "hc-1",
      type: "crossTraining",
      startedAt: "2026-12-09T21:00:00.000Z",
      endedAt: "2026-12-09T21:50:00.000Z",
      distanceM: 5230.5,
      steps: 4100,
      source: "Samsung Health",
    });
  });
});

describe("reduceSamples", () => {
  test("600 valores viram 60, preservando o primeiro e o último", () => {
    const values = Array.from({ length: 600 }, (_, i) => i);
    const out = reduceSamples(values, 60);
    expect(out).toHaveLength(60);
    expect(out[0]).toBe(0);
    expect(out.at(-1)).toBe(599);
  });

  test("abaixo do máximo, devolve os mesmos valores", () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(reduceSamples(values, 60)).toEqual(values);
  });
});
