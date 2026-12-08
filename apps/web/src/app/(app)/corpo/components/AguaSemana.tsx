import { cn } from "@bloomy/ui/lib/utils";

import { waterBarLabel, waterWeekLabel } from "../hooks/format";
import type { WaterWeekDay } from "../hooks/useAguaSemana";

const INITIALS = ["S", "T", "Q", "Q", "S", "S", "D"];
const BAR_AREA_PX = 96;

/** Água de cada dia da semana (seg→dom) contra a meta. `days` nulo = carregando:
 *  reserva o espaço do card com as barras vazias. */
export function AguaSemana({
  days,
  goalMl,
  today,
}: {
  days: WaterWeekDay[] | null;
  goalMl: number;
  today: string;
}) {
  const rows = days ?? INITIALS.map((_, i) => ({ day: String(i), totalMl: 0 }));
  const scale = Math.max(goalMl, ...rows.map((d) => d.totalMl), 1);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold text-ink">Água na semana</h2>
      <div className="rounded-card-lg bg-white p-4 shadow-card">
        <div className="flex h-28 items-end justify-between gap-2">
          {rows.map((d, i) => {
            const isToday = d.day === today;
            return (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                <div
                  role="img"
                  aria-label={days ? waterBarLabel(d.day, d.totalMl) : undefined}
                  className={cn(
                    "w-full rounded-t-[10px] rounded-b-[4px]",
                    d.totalMl >= goalMl ? "bg-lilac" : "bg-lilac-tint",
                    isToday && "ring-2 ring-lilac ring-offset-2",
                  )}
                  style={{ height: Math.max(4, (d.totalMl / scale) * BAR_AREA_PX) }}
                />
                <span
                  className={cn(
                    "text-xs font-extrabold",
                    isToday ? "text-lilac-deep" : "text-ink-faint",
                  )}
                >
                  {INITIALS[i]}
                </span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs font-semibold text-ink-read">
          {days ? waterWeekLabel(days, goalMl, today) : " "}
        </p>
      </div>
    </section>
  );
}
