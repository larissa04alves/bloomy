"use client";

import type { ReactNode } from "react";

import { ArrowDownIcon, ArrowUpIcon, EqualsIcon, FireIcon, TimerIcon } from "@phosphor-icons/react";

import type { ActivityWeek } from "@/lib/api-types";

import { comparedTo, formatMinutes, mostPracticed, variation } from "../hooks/atividades";

/** Quadro "Sua semana": kcal e tempo contra a semana anterior; em pé, leva junto o
 *  "O que mais praticou". */
export function SuaSemana({
  week,
  today,
  praticou = false,
}: {
  week: ActivityWeek;
  today: string;
  praticou?: boolean;
}) {
  const kcal = variation(week.totals.kcal, week.previous.kcal, "kcal");
  const min = variation(week.totals.minutes, week.previous.minutes, "min");
  return (
    <Quadro title="Sua semana" hint={`vs. ${comparedTo(week.start, today)}`}>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-0.5 rounded-[18px] bg-lilac-tint-soft px-3.5 py-3">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-ink-read">
            <FireIcon size={16} weight="fill" className="text-pink-bright" />
            Calorias
          </span>
          <b className="font-display text-2xl leading-tight font-bold text-ink">
            {new Intl.NumberFormat("pt-BR").format(week.totals.kcal)}
            <small className="ml-0.5 font-display text-sm font-bold text-ink-read">kcal</small>
          </b>
          <Variacao {...kcal} />
        </div>
        <div className="flex flex-col gap-0.5 rounded-[18px] bg-lilac-tint-soft px-3.5 py-3">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-ink-read">
            <TimerIcon size={16} weight="fill" className="text-pink-bright" />
            Tempo
          </span>
          <b className="font-display text-2xl leading-tight font-bold text-ink">{formatMinutes(week.totals.minutes)}</b>
          <Variacao {...min} />
        </div>
      </div>
      {praticou ? (
        <>
          <span className="text-xs font-extrabold text-ink-read">O que mais praticou</span>
          <ListaPraticou week={week} />
        </>
      ) : null}
    </Quadro>
  );
}

/** Quadro "O que você mais praticou" (deitado, separado de "Sua semana"). */
export function MaisPraticou({ week }: { week: ActivityWeek }) {
  if (week.items.length === 0) return null;
  return (
    <Quadro title="O que você mais praticou">
      <ListaPraticou week={week} />
    </Quadro>
  );
}

function ListaPraticou({ week }: { week: ActivityWeek }) {
  const rows = mostPracticed(week.items);
  const top = rows[0]?.count ?? 1;
  if (rows.length === 0) return <span className="text-sm font-semibold text-ink-read">Nada registrado ainda.</span>;
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[110px_1fr_28px] items-center gap-2.5 text-sm font-extrabold text-ink">
          <span className="truncate">{r.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-lilac-tint-soft">
            <i className="block h-full rounded-full bg-pink-bright" style={{ width: `${(r.count / top) * 100}%` }} />
          </span>
          <span className="text-right text-ink-read">{r.count}</span>
        </div>
      ))}
    </div>
  );
}

/** Variação em tinta neutra; a seta dá a direção. */
export function Variacao({ dir, text, suffix }: { dir: "up" | "down" | "same"; text: string; suffix?: string }) {
  const Icon = dir === "up" ? ArrowUpIcon : dir === "down" ? ArrowDownIcon : EqualsIcon;
  return (
    <span className="flex items-center gap-1 text-xs font-bold text-ink-read">
      <Icon size={13} weight="bold" className="shrink-0 text-ink" />
      {dir === "same" || !suffix ? text : `${text} que ${suffix}`}
    </span>
  );
}

export function Quadro({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3.5 rounded-card-lg bg-white p-4.5 shadow-card">
      <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
        {title}
        {hint ? <small className="ml-auto text-xs font-bold text-ink-read">{hint}</small> : null}
      </h3>
      {children}
    </section>
  );
}
