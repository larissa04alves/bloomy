"use client";

import { CalendarDotsIcon } from "@phosphor-icons/react";

import { cn } from "@bloomy/ui/lib/utils";

import { BottomSheet } from "@/components/bottom-sheet";

import { formatKcal, weekLabel } from "../hooks/atividades";
import type { Atividades } from "../hooks/useAtividades";

/** Semanas recentes com uma barra de kcal; tocar abre a semana. */
export function EscolherSemanaSheet({ atividades: a }: { atividades: Atividades }) {
  const top = Math.max(1, ...a.weeks.map((w) => w.kcal));
  return (
    <BottomSheet
      open={a.pickerOpen}
      onOpenChange={(open) => {
        if (!open) a.closePicker();
      }}
      title="Escolher semana"
      subtitle="Semanas recentes"
      tone="lilac"
      icon={<CalendarDotsIcon size={18} weight="fill" />}
    >
      <div className="flex flex-col gap-1 pb-4">
        {a.weeks.map((w) => {
          const { range, relative } = weekLabel(w.start, a.today);
          return (
            <button
              key={w.start}
              type="button"
              onClick={() => a.goTo(w.start)}
              className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left", w.start === a.start && "bg-lilac-tint")}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <b className="font-display text-sm font-bold text-ink">{range}</b>
                <span className="truncate text-xs font-bold text-ink-read">
                  {relative} · {w.count === 1 ? "1 atividade" : `${w.count} atividades`}
                </span>
              </span>
              <span className="h-2 w-14 shrink-0 overflow-hidden rounded-full bg-lilac-tint-soft">
                <i className="block h-full rounded-full bg-lilac" style={{ width: `${(w.kcal / top) * 100}%` }} />
              </span>
              <span className="w-18 shrink-0 text-right font-display text-sm font-bold text-lilac-deep">{formatKcal(w.kcal)}</span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
