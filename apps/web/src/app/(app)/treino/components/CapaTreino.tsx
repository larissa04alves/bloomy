"use client";

import { BarbellIcon, CaretDownIcon, CaretLeftIcon, CaretRightIcon, FireIcon, SneakerMoveIcon, TimerIcon } from "@phosphor-icons/react";

import { cn } from "@bloomy/ui/lib/utils";

import { dateLabel } from "@/app/(app)/home/hooks/format";
import type { ActivityWeek, WorkoutSummary } from "@/lib/api-types";
import { weekDays } from "@/server/shared/day";

import { formatKcal, formatMinutes, weekLabel } from "../hooks/atividades";
import type { Atividades } from "../hooks/useAtividades";

export type TreinoAba = "treinos" | "atividades";

const DOW = ["S", "T", "Q", "Q", "S", "S", "D"];

/** Capa colorida do celular (rosa = Treinos, lilás = Atividades) com as abas num cartão
 *  flutuante na borda de baixo. */
export function CapaTreino({
  aba,
  onAba,
  summary,
  atividades,
}: {
  aba: TreinoAba;
  onAba: (aba: TreinoAba) => void;
  summary: WorkoutSummary | null;
  atividades: Atividades;
}) {
  const lilac = aba === "atividades";
  return (
    <div className="-mx-5.5 -mt-6 flex flex-col">
      <div
        className={cn(
          "relative overflow-hidden rounded-b-4xl px-5.5 pt-6 pb-14.5 transition-colors duration-300",
          lilac ? "bg-lilac-tint" : "bg-pink-tint",
        )}
      >
        <span
          className={cn(
            "absolute -top-10 -right-12.5 size-45 rounded-full opacity-35 transition-colors duration-300",
            lilac ? "bg-lilac" : "bg-pink",
          )}
        />
        <span
          className={cn(
            "absolute top-18.5 right-24 size-22.5 rounded-full opacity-22 transition-colors duration-300",
            lilac ? "bg-lilac" : "bg-pink",
          )}
        />
        {lilac ? <CapaAtividades atividades={atividades} /> : <CapaTreinos summary={summary} today={atividades.today} />}
      </div>

      <div className="relative z-10 mx-5.5 -mt-9 grid grid-cols-2 rounded-3xl bg-white p-1.5 shadow-[0_12px_28px_rgba(120,86,164,0.14)]">
        <AbasBotoes aba={aba} onAba={onAba} summary={summary} atividades={atividades} />
      </div>
    </div>
  );
}

/** Os dois botões de aba (Treinos rosa, Atividades lilás): cartão flutuante no celular,
 *  dentro da faixa no tablet. */
export function AbasBotoes({
  aba,
  onAba,
  summary,
  atividades,
}: {
  aba: TreinoAba;
  onAba: (aba: TreinoAba) => void;
  summary: WorkoutSummary | null;
  atividades: Atividades;
}) {
  return (
    <>
      <AbaBotao
        on={aba === "treinos"}
        tone="pink"
        icon={<BarbellIcon size={19} weight="fill" />}
        title="Treinos"
        hint={summary ? `${summary.weekCount} de ${summary.weekTarget} dias` : "…"}
        onClick={() => onAba("treinos")}
      />
      <AbaBotao
        on={aba === "atividades"}
        tone="lilac"
        icon={<SneakerMoveIcon size={19} weight="fill" />}
        title="Atividades"
        hint={atividades.todayKcal !== null ? `${formatKcal(atividades.todayKcal)} hoje` : "…"}
        onClick={() => onAba("atividades")}
      />
    </>
  );
}

function AbaBotao({
  on,
  tone,
  icon,
  title,
  hint,
  onClick,
}: {
  on: boolean;
  tone: "pink" | "lilac";
  icon: React.ReactNode;
  title: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "flex items-center gap-2.5 rounded-[18px] p-2.5 text-left transition-colors duration-300",
        on && (tone === "pink" ? "bg-pink-tint" : "bg-lilac-tint"),
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl transition-colors duration-300",
          on ? (tone === "pink" ? "bg-pink-bright text-white" : "bg-lilac text-white") : "bg-lilac-tint-soft text-ink-faint",
        )}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <b className="font-display text-base font-bold text-ink">{title}</b>
        <small className="truncate text-xs font-bold text-ink-read">{hint}</small>
      </span>
    </button>
  );
}

function CapaTreinos({ summary, today }: { summary: WorkoutSummary | null; today: string }) {
  return (
    <div className="relative flex flex-col">
      <div className="flex items-end justify-between">
        <TituloTreinos today={today} />
        <FogoSequencia summary={summary} />
      </div>
      <DiasTreinos summary={summary} today={today} className="mt-3 justify-between" />
    </div>
  );
}

export function TituloTreinos({ today }: { today: string }) {
  return (
    <div className="flex flex-col">
      <p className="text-sm font-extrabold text-pink-deep">{dateLabel(today)}</p>
      <h1 className="mt-0.5 flex h-9 items-center font-display text-2xl font-bold text-ink">Treinos</h1>
    </div>
  );
}

/** "N dias seguidos", só a partir de 2. */
export function FogoSequencia({ summary }: { summary: WorkoutSummary | null }) {
  if (!summary || summary.streak < 2) return null;
  return (
    <span className="mb-0.5 flex items-center gap-1.25 rounded-full bg-white px-3 py-1.5 font-display text-sm font-bold text-pink-deep">
      <FireIcon size={16} weight="fill" className="text-pink-bright" />
      {summary.streak} dias seguidos
    </span>
  );
}

export function DiasTreinos({
  summary,
  today,
  className,
}: {
  summary: WorkoutSummary | null;
  today: string;
  className?: string;
}) {
  const todayIndex = weekDays(today).indexOf(today);
  return (
    <div className={cn("flex gap-2", className)}>
      {DOW.map((d, i) => {
        const on = summary?.weekDays[i] ?? false;
        return (
          <span
            key={i}
            className={cn(
              "grid size-7.5 place-items-center rounded-full text-xs font-extrabold",
              on ? "bg-pink-bright text-white" : "bg-white text-[#b58fa3]",
              i === todayIndex && !on && "outline-2 -outline-offset-2 outline-pink-bright",
            )}
          >
            {d}
          </span>
        );
      })}
    </div>
  );
}

function CapaAtividades({ atividades: a }: { atividades: Atividades }) {
  const week: ActivityWeek | null = a.week;
  return (
    <div className="relative flex flex-col">
      <NavSemana atividades={a} className="w-full" />
      <DiasAtividades atividades={a} className="mt-3.5 justify-between" />
      <div className="mt-3 flex gap-2">
        <span className="flex items-center gap-1.25 rounded-full bg-white px-3 py-1.5 font-display text-sm font-bold text-lilac-deep">
          <FireIcon size={16} weight="fill" />
          {formatKcal(week?.totals.kcal ?? 0)}
        </span>
        <span className="flex items-center gap-1.25 rounded-full bg-white px-3 py-1.5 font-display text-sm font-bold text-lilac-deep">
          <TimerIcon size={16} weight="fill" />
          {formatMinutes(week?.totals.minutes ?? 0)}
        </span>
      </div>
    </div>
  );
}

/** Setas e rótulo da semana; tocar no rótulo abre a gaveta de semanas. */
export function NavSemana({ atividades: a, className }: { atividades: Atividades; className?: string }) {
  const { range, relative } = weekLabel(a.start, a.today);
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <SetaSemana label="Semana anterior" disabled={!a.canPrev} onClick={a.prev}>
        <CaretLeftIcon size={16} weight="bold" />
      </SetaSemana>
      <button type="button" onClick={a.openPicker} className="flex min-w-42.5 flex-1 flex-col items-center rounded-2xl py-0.5">
        <b className="flex items-center gap-1 font-display text-2xl font-bold text-ink">
          {range}
          <CaretDownIcon size={12} weight="bold" className="text-lilac-deep" />
        </b>
        <small className="text-xs font-extrabold text-lilac-deep">{relative}</small>
      </button>
      <SetaSemana label="Próxima semana" disabled={!a.canNext} onClick={a.next}>
        <CaretRightIcon size={16} weight="bold" />
      </SetaSemana>
    </div>
  );
}

export function DiasAtividades({ atividades: a, className }: { atividades: Atividades; className?: string }) {
  return (
    <div className={cn("flex gap-2", className)}>
      {weekDays(a.start).map((day, i) => {
        const on = a.week?.days[i] ?? false;
        return (
          <span
            key={day}
            className={cn(
              "grid size-7.5 place-items-center rounded-full text-xs font-extrabold",
              on ? "bg-lilac text-white" : "bg-white text-[#9a8cb5]",
              day === a.today && !on && "outline-2 -outline-offset-2 outline-lilac",
              day > a.today && "opacity-50",
            )}
          >
            {DOW[i]}
          </span>
        );
      })}
    </div>
  );
}

function SetaSemana({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-lilac-deep shadow-card-sm disabled:bg-transparent disabled:text-control-off disabled:shadow-none"
    >
      {children}
    </button>
  );
}
