import { describe, expect, test } from "bun:test";

import type { ActivityMatchContext } from "@/lib/api-types";

import { annotateCandidates } from "./activity-overlap";

/** Horário de 09/12/2026 no fuso BR. */
const at = (hhmm: string) => `2026-12-09T${hhmm}:00-03:00`;

const candidate = (hcId: string, from: string, to: string, type = "crossTraining") => ({
  hcId,
  type,
  startedAt: at(from),
  endedAt: at(to),
});

const session = (id: string, from: string, to: string, linked = false) => ({
  id,
  name: `Treino ${id}`,
  startedAt: at(from),
  endedAt: at(to),
  linked,
});

const ctx = (over: Partial<ActivityMatchContext> = {}): ActivityMatchContext => ({
  sessions: [],
  imported: [],
  ...over,
});

describe("annotateCandidates: junto ao treino do Bloomy", () => {
  test("atividade quase toda dentro da sessão concluída recebe o link", () => {
    const [state] = annotateCandidates(
      [candidate("a", "18:00", "19:00")],
      ctx({ sessions: [session("s1", "18:10", "19:05")] }),
    );
    expect(state.linkSessionId).toBe("s1");
    expect(state.linkSessionName).toBe("Treino s1");
  });

  test("caminhada de 2h que encosta 10 min numa sessão não é ligada", () => {
    const [state] = annotateCandidates(
      [candidate("a", "16:00", "18:00", "walking")],
      ctx({ sessions: [session("s1", "17:50", "18:30")] }),
    );
    expect(state.linkSessionId).toBeNull();
    expect(state.linkSessionName).toBeNull();
  });

  test("duas atividades na mesma sessão: só a de maior cruzamento recebe o link", () => {
    const states = annotateCandidates(
      [candidate("curta", "18:20", "18:40"), candidate("longa", "18:00", "19:00")],
      ctx({ sessions: [session("s1", "18:00", "19:00")] }),
    );
    expect(states.find((s) => s.hcId === "longa")?.linkSessionId).toBe("s1");
    expect(states.find((s) => s.hcId === "curta")?.linkSessionId).toBeNull();
  });

  test("sessão que já tem atividade ligada não recebe outra", () => {
    const [state] = annotateCandidates(
      [candidate("a", "18:00", "19:00")],
      ctx({ sessions: [session("s1", "18:00", "19:00", true)] }),
    );
    expect(state.linkSessionId).toBeNull();
  });
});

describe("annotateCandidates: mesmo horário", () => {
  test("duas gravações da mesma corrida conflitam entre si", () => {
    const states = annotateCandidates(
      [candidate("a", "07:00", "07:40", "running"), candidate("b", "07:02", "07:41", "running")],
      ctx(),
    );
    expect(states.find((s) => s.hcId === "a")?.conflictsWith).toEqual([{ id: "b", label: "Corrida", registered: false }]);
    expect(states.find((s) => s.hcId === "b")?.conflictsWith).toEqual([{ id: "a", label: "Corrida", registered: false }]);
  });

  test("cruzamento abaixo da metade da menor não é conflito", () => {
    const states = annotateCandidates(
      [candidate("a", "07:00", "07:40"), candidate("b", "07:35", "08:30")],
      ctx(),
    );
    expect(states.every((s) => s.conflictsWith.length === 0)).toBe(true);
  });

  test("candidata que já está registrada vem marcada", () => {
    const [state] = annotateCandidates(
      [candidate("a", "07:00", "07:40")],
      ctx({ imported: [{ hcId: "a", type: "crossTraining", startedAt: at("07:00"), endedAt: at("07:40"), linked: false }] }),
    );
    expect(state.registered).toBe(true);
  });

  test("candidata no horário de uma atividade solta já registrada conflita com ela", () => {
    const [state] = annotateCandidates(
      [candidate("novo", "07:05", "07:40", "running")],
      ctx({ imported: [{ hcId: "velho", type: "walking", startedAt: at("07:00"), endedAt: at("07:40"), linked: false }] }),
    );
    expect(state.registered).toBe(false);
    expect(state.conflictsWith).toEqual([{ id: "velho", label: "Caminhada", registered: true }]);
  });
});

describe("annotateCandidates: mesmo horário de algo já ligado", () => {
  test("cruza a sessão do Bloomy que já tem atividade: conflito com o nome do treino, sem link", () => {
    const [state] = annotateCandidates(
      [candidate("strava", "18:00", "19:00")],
      ctx({ sessions: [session("s1", "18:00", "19:00", true)] }),
    );
    expect(state.linkSessionId).toBeNull();
    expect(state.conflictsWith).toEqual([{ id: "session:s1", label: "Treino s1", registered: true }]);
  });

  test("cruza uma importada que está ligada a uma sessão: conflito com ela", () => {
    const [state] = annotateCandidates(
      [candidate("strava", "18:00", "19:00")],
      ctx({ imported: [{ hcId: "samsung", type: "strengthTraining", startedAt: at("18:00"), endedAt: at("19:00"), linked: true }] }),
    );
    expect(state.conflictsWith).toEqual([{ id: "samsung", label: "Musculação", registered: true }]);
  });
});
