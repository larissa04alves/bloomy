import { describe, expect, test } from "bun:test";

import type { CandidateState } from "@/lib/activity-overlap";
import type { HealthActivityInput } from "@/lib/api-types";

import { buildRegistrations, canSelect, toggleSelected } from "./registrar";

const state = (hcId: string, over: Partial<CandidateState> = {}): CandidateState => ({
  hcId,
  registered: false,
  linkSessionId: null,
  linkSessionName: null,
  conflictsWith: [],
  ...over,
});

const input = (hcId: string): HealthActivityInput => ({
  hcId,
  type: "crossTraining",
  startedAt: "2026-12-09T21:00:00.000Z",
  endedAt: "2026-12-09T21:50:00.000Z",
  kcal: 486,
  hrAvg: null,
  hrMax: null,
  hrSamples: [],
  distanceM: null,
  steps: null,
  source: "Samsung Health",
});

describe("seleção da gaveta Registrar atividade", () => {
  test("já registrada não seleciona", () => {
    const states = [state("a", { registered: true })];
    expect(canSelect(states[0], new Set())).toBe(false);
    expect(toggleSelected(new Set(), "a", states)).toEqual(new Set());
  });

  test("marcar uma desabilita a do mesmo horário", () => {
    const states = [
      state("a", { conflictsWith: [{ id: "b", label: "Corrida", registered: false }] }),
      state("b", { conflictsWith: [{ id: "a", label: "Corrida", registered: false }] }),
    ];
    const selected = toggleSelected(new Set(), "a", states);
    expect(selected).toEqual(new Set(["a"]));
    expect(canSelect(states[1], selected)).toBe(false);
    expect(toggleSelected(selected, "b", states)).toEqual(new Set(["a"]));
  });

  test("no mesmo horário de algo já registrado não seleciona", () => {
    const states = [state("a", { conflictsWith: [{ id: "session:s1", label: "Pernas", registered: true }] })];
    expect(canSelect(states[0], new Set())).toBe(false);
    expect(toggleSelected(new Set(), "a", states)).toEqual(new Set());
  });

  test("tocar de novo desmarca", () => {
    expect(toggleSelected(new Set(["a"]), "a", [state("a")])).toEqual(new Set());
  });
});

describe("buildRegistrations", () => {
  test("leva o link da sessão, a menos que o interruptor esteja desligado", () => {
    const states = [state("a", { linkSessionId: "s1" }), state("b", { linkSessionId: "s2" }), state("c")];
    const out = buildRegistrations([input("a"), input("b"), input("c")], states, new Set(["a", "b"]), new Set(["b"]));
    expect(out.map((r) => [r.hcId, r.linkSessionId])).toEqual([
      ["a", "s1"],
      ["b", null],
    ]);
  });
});
