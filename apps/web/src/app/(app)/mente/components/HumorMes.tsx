import type { Mood } from "@/lib/api-types";

import { MOOD_RECORD_COLOR, monthDayMoodLabel } from "../hooks/mente-helpers";

const WEEKDAY_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"];

const LEGEND: [Mood, string][] = [
  ["good", "Bem"],
  ["great", "Ótimo"],
  ["neutral", "Neutro / pra baixo"],
  ["sad", "Muito pra baixo"],
];

/** Humor de cada dia do mês, com as mesmas cores do "Como foi sua semana". */
export function HumorMes({
  monthLabel,
  grid,
}: {
  monthLabel: string;
  grid: { leading: number; days: { day: string; mood: Mood | null }[] };
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold text-ink">Seu humor em {monthLabel}</h2>
      <div className="rounded-card bg-white p-4 shadow-card">
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAY_LETTERS.map((d, i) => (
            <span key={i} className="text-xs font-extrabold text-ink-faint">
              {d}
            </span>
          ))}
          {Array.from({ length: grid.leading }, (_, i) => (
            <span key={`lead-${i}`} />
          ))}
          {grid.days.map((d, i) => (
            <span
              key={d.day}
              role="img"
              aria-label={monthDayMoodLabel(d.day, d.mood)}
              className={
                d.mood
                  ? "mx-auto grid size-7 place-items-center rounded-full text-xs font-extrabold text-white"
                  : "mx-auto grid size-7 place-items-center rounded-full bg-lilac-tint-soft text-xs font-extrabold text-ink-faint"
              }
              style={d.mood ? { background: MOOD_RECORD_COLOR[d.mood] } : undefined}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold text-ink-read">
          {LEGEND.map(([mood, label]) => (
            <span key={mood} className="flex items-center gap-1">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ background: MOOD_RECORD_COLOR[mood] }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
