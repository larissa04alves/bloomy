import { cn } from "@bloomy/ui/lib/utils";

import type { WeekProgressDay } from "@/lib/api-types";

import { weekDayAriaLabel, weekProgressLabel } from "../hooks/format";

const INITIALS = ["S", "T", "Q", "Q", "S", "S", "D"];

/** Progresso das metas de cada dia da semana (seg→dom). `stacked` empilha o
 *  título sobre os dias, com anéis menores, para a coluna estreita do tablet. */
export function SuaSemana({
  days,
  today,
  stacked = false,
}: {
  /** `null` = carregando: reserva o espaço do card com anéis vazios. */
  days: WeekProgressDay[] | null;
  today: string;
  stacked?: boolean;
}) {
  const size = stacked ? 28 : 34;
  const stroke = stacked ? 3.5 : 4;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const rows: (WeekProgressDay | null)[] = days ?? Array.from({ length: 7 }, () => null);

  return (
    <section
      className={cn(
        "flex rounded-card-lg bg-white px-4 py-3 shadow-card",
        stacked ? "flex-col items-stretch gap-3" : "items-center gap-4",
      )}
    >
      <div className="flex flex-col">
        <span className="font-display text-sm font-bold text-ink">Sua semana</span>
        <span className="text-xs font-semibold text-ink-soft">
          {days ? weekProgressLabel(days) : "\u00A0"}
        </span>
      </div>

      <ul className={cn("flex", stacked ? "justify-between" : "ml-auto gap-2.5")}>
        {rows.map((d, i) => {
          const isToday = d?.day === today;
          const ratio = d && d.total > 0 ? Math.min(1, d.done / d.total) : 0;
          return (
            <li
              key={d?.day ?? i}
              className={cn(
                "flex flex-col items-center gap-1 rounded-control py-1",
                stacked ? "px-0.5" : "px-1",
                isToday && "bg-lilac-tint",
              )}
            >
              <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="-rotate-90"
                {...(d ? { role: "img", "aria-label": weekDayAriaLabel(d, i) } : { "aria-hidden": true })}
              >
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  strokeWidth={stroke}
                  className={isToday ? "stroke-white" : "stroke-lilac-tint"}
                />
                {ratio > 0 && (
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={circ * (1 - ratio)}
                    className={ratio >= 1 ? "stroke-green-mid" : "stroke-lilac"}
                  />
                )}
              </svg>
              <span
                className={cn(
                  "text-xs font-extrabold",
                  isToday ? "text-lilac-deep" : "text-ink-faint",
                )}
              >
                {INITIALS[i]}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
