"use client";

import type { Checkin, WeekMood } from "@/lib/api-types";
import { useLayout } from "@/lib/use-layout";
import { dayFor } from "@/server/shared/day";

import { anxietyPeakLabel, monthMoods, weekAnxiety } from "./mente-helpers";
import { useMenteHistorico } from "./useMenteHistorico";

const MONTH_FMT = new Intl.DateTimeFormat("pt-BR", { month: "long" });

/** Humor do mês e ansiedade da semana, só do tablet: no celular nada é buscado. */
export function useMenteTablet(today: Checkin | null, week: WeekMood[]) {
  const { checkins, loading } = useMenteHistorico(today, useLayout() !== "phone");

  const month = dayFor().slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const values = weekAnxiety(
    checkins,
    week.map((d) => d.day),
  );

  return {
    humorMes: {
      monthLabel: MONTH_FMT.format(new Date(y, m - 1, 1)),
      grid: monthMoods(month, checkins),
    },
    ansiedadeSemana: { values: loading ? null : values, label: anxietyPeakLabel(values) },
  };
}
