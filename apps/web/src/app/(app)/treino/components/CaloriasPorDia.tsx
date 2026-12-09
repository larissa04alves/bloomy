"use client";

import { cn } from "@bloomy/ui/lib/utils";

import type { ActivityWeek } from "@/lib/api-types";
import { weekDays } from "@/server/shared/day";

import { comparedTo, variation } from "../hooks/atividades";
import { Quadro, Variacao } from "./SuaSemana";

const DOW = ["S", "T", "Q", "Q", "S", "S", "D"];
const BAR_MAX = 110;

/** Barras de kcal por dia: esta semana em rosa ao lado da anterior em lilás claro. */
export function CaloriasPorDia({
  week,
  today,
  comVariacao = false,
}: {
  week: ActivityWeek;
  today: string;
  comVariacao?: boolean;
}) {
  const top = Math.max(1, ...week.kcalByDay, ...week.prevKcalByDay);
  const height = (v: number) => Math.max(4, Math.round((v / top) * BAR_MAX));
  return (
    <Quadro title="Calorias por dia">
      <div className="grid h-35 grid-cols-7 items-end gap-2 pt-1.5">
        {weekDays(week.start).map((day, i) => (
          <div
            key={day}
            className={cn("flex h-full flex-col items-center justify-end gap-1.5", day > today && "opacity-40")}
          >
            <div className="flex h-full items-end gap-0.75">
              <i className="block w-3.5 rounded-t-[7px] rounded-b-sm bg-ring-track" style={{ height: height(week.prevKcalByDay[i] ?? 0) }} />
              <i
                className={cn("block w-3.5 rounded-t-[7px] rounded-b-sm", week.kcalByDay[i] ? "bg-pink-bright" : "bg-hairline")}
                style={{ height: height(week.kcalByDay[i] ?? 0) }}
              />
            </div>
            <span className={cn("text-xs font-extrabold text-ink-read", day === today && "text-pink-deep")}>{DOW[i]}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-3.5 text-xs font-bold text-ink-read">
        <span className="flex items-center gap-1.25">
          <i className="block size-2.5 rounded-[3px] bg-pink-bright" />
          Esta semana
        </span>
        <span className="flex items-center gap-1.25">
          <i className="block size-2.5 rounded-[3px] bg-ring-track" />
          Semana anterior
        </span>
      </div>
      {comVariacao ? (
        <Variacao {...variation(week.totals.kcal, week.previous.kcal, "kcal")} suffix={comparedTo(week.start, today)} />
      ) : null}
    </Quadro>
  );
}
