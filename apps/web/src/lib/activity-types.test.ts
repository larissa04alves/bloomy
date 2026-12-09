import { describe, expect, test } from "bun:test";

import { activityKind } from "./activity-types";

describe("activityKind", () => {
  test("crossTraining aparece como CrossFit", () => {
    expect(activityKind("crossTraining")).toEqual({ label: "CrossFit", icon: "lightning" });
  });

  test("corrida, caminhada e bicicleta", () => {
    expect(activityKind("running")).toEqual({ label: "Corrida", icon: "run" });
    expect(activityKind("walking")).toEqual({ label: "Caminhada", icon: "walk" });
    expect(activityKind("cycling")).toEqual({ label: "Bicicleta", icon: "bike" });
  });

  test("musculação vem de strengthTraining e weightlifting", () => {
    expect(activityKind("strengthTraining")).toEqual({ label: "Musculação", icon: "barbell" });
    expect(activityKind("weightlifting")).toEqual({ label: "Musculação", icon: "barbell" });
  });

  test("tipo desconhecido vira Atividade genérica", () => {
    expect(activityKind("xyz")).toEqual({ label: "Atividade", icon: "generic" });
  });
});
