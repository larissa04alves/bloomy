import { describe, expect, it } from "bun:test";

import { MOOD_ORDER } from "@/lib/api-types";
import type { Checkin } from "@/lib/api-types";
import {
  anxietyPeakLabel,
  dayMoodLabel,
  monthDayMoodLabel,
  monthMoods,
  relativeDay,
  timeOf,
  weekAnxiety,
  weekSentence,
} from "./mente-helpers";

const checkin = (day: string, mood: Checkin["mood"], anxiety: number | null = null): Checkin => ({
  id: day,
  day,
  mood,
  anxiety,
  note: null,
  createdAt: "",
  updatedAt: "",
});

describe("MOOD_ORDER", () => {
  it("vai do pior ao melhor humor, 5 valores", () => {
    expect(MOOD_ORDER).toEqual(["sad", "meh", "neutral", "good", "great"]);
  });
});

describe("relativeDay", () => {
  it("hoje → 'Hoje'", () => {
    expect(relativeDay("2026-07-15", "2026-07-15")).toBe("Hoje");
  });
  it("ontem → 'Ontem'", () => {
    expect(relativeDay("2026-07-14", "2026-07-15")).toBe("Ontem");
  });
  it("2–6 dias atrás → dia da semana capitalizado", () => {
    expect(relativeDay("2026-07-11", "2026-07-15")).toBe("Sábado");
  });
  it("≥7 dias atrás → data curta 'dd mês'", () => {
    expect(relativeDay("2026-07-02", "2026-07-15")).toBe("2 jul");
  });
});

describe("timeOf", () => {
  it("converte ISO UTC para HH:mm no fuso BR (UTC-3)", () => {
    expect(timeOf("2026-07-15T17:32:00.000Z")).toBe("14:32");
  });
});

describe("dayMoodLabel", () => {
  it("dia com humor → 'Dia-da-semana: palavra'", () => {
    // 2026-07-13 é uma segunda-feira
    expect(dayMoodLabel("2026-07-13", "good")).toBe("Segunda-feira: bem");
  });
  it("dia sem humor → 'sem registro'", () => {
    expect(dayMoodLabel("2026-07-19", null)).toBe("Domingo: sem registro");
  });
});

describe("monthDayMoodLabel", () => {
  it("dia com humor → 'D de mês: palavra'", () => {
    expect(monthDayMoodLabel("2026-12-07", "good")).toBe("7 de dezembro: bem");
  });
  it("dia sem humor → 'sem registro'", () => {
    expect(monthDayMoodLabel("2026-12-01", null)).toBe("1 de dezembro: sem registro");
  });
});

describe("weekSentence", () => {
  const wk = (moods: (string | null)[]) =>
    moods.map((m, i) => ({ day: `2026-07-1${i}`, mood: m })) as any;
  it("sem humor → convite", () => {
    expect(weekSentence(wk([null, null, null, null, null, null, null]))).toContain("aparecer aqui");
  });
  it("um dia só → começando", () => {
    expect(weekSentence(wk(["good", null, null, null, null, null, null]))).toContain("no seu ritmo");
  });
  it("mais leves que pesados", () => {
    expect(weekSentence(wk(["good", "great", "good", "sad", null, null, null]))).toContain("leves que pesados");
  });
  it("mais pesados → acolhe", () => {
    expect(weekSentence(wk(["sad", "meh", "sad", "good", null, null, null]))).toContain("tá tudo bem");
  });
  it("empate → altos e baixos", () => {
    expect(weekSentence(wk(["good", "sad", "neutral", null, null, null, null]))).toContain("altos e baixos");
  });
});

describe("monthMoods", () => {
  it("novembro de 2026 começa num domingo: 6 espaços antes do dia 1", () => {
    const { leading, days } = monthMoods("2026-11", []);
    expect(leading).toBe(6);
    expect(days).toHaveLength(30);
  });
  it("dezembro de 2026 começa numa terça: 1 espaço, 31 dias", () => {
    const { leading, days } = monthMoods("2026-12", []);
    expect(leading).toBe(1);
    expect(days).toHaveLength(31);
    expect(days[0].day).toBe("2026-12-01");
  });
  it("dia com check-in leva o humor; sem check-in (ou sem humor) é null", () => {
    const { days } = monthMoods("2026-12", [
      checkin("2026-12-02", "good"),
      checkin("2026-12-03", null, 40),
      checkin("2026-11-30", "sad"),
    ]);
    expect(days[1].mood).toBe("good");
    expect(days[2].mood).toBeNull();
    expect(days[0].mood).toBeNull();
  });
});

describe("weekAnxiety", () => {
  it("alinha a ansiedade de cada dia da semana; ausente = null", () => {
    const week = ["2026-12-07", "2026-12-08", "2026-12-09"];
    expect(weekAnxiety([checkin("2026-12-09", "good", 70), checkin("2026-12-07", null, 0)], week)).toEqual([
      0,
      null,
      70,
    ]);
  });
});

describe("anxietyPeakLabel", () => {
  it("pico na quarta", () => {
    expect(anxietyPeakLabel([30, 45, 70, 55, 40, 25, 35])).toBe("Mais agitada na quarta");
  });
  it("dia masculino leva 'no'", () => {
    expect(anxietyPeakLabel([null, null, null, null, null, 10, 80])).toBe("Mais agitada no domingo");
    expect(anxietyPeakLabel([null, null, null, null, null, 90, 80])).toBe("Mais agitada no sábado");
  });
  it("menos de 2 valores → null", () => {
    expect(anxietyPeakLabel([null, 50, null])).toBeNull();
    expect(anxietyPeakLabel([])).toBeNull();
  });
});
