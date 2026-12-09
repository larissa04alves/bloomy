"use client";

import type { ReactNode } from "react";

import { ArrowCounterClockwiseIcon, BarbellIcon, CaretRightIcon, MoonStarsIcon, PlusIcon } from "@phosphor-icons/react";

import { cn } from "@bloomy/ui/lib/utils";

import { activityKind } from "@/lib/activity-types";
import type { ActivityItem } from "@/lib/api-types";

import { groupByDay, itemDetail, itemLabel, timeOf, weekLabel } from "../hooks/atividades";
import type { Atividades } from "../hooks/useAtividades";
import { AtividadeIcone } from "./AtividadeIcone";

/** Corpo da aba Atividades: lista por dia (mais recente primeiro), "Voltar para esta
 *  semana" fora da atual e o cartão de descanso na semana vazia. */
export function AtividadesSemana({
  atividades: a,
  registrar,
  selectedId,
  descanso = true,
}: {
  atividades: Atividades;
  /** Cartão "Registrar atividade" (só no app e na semana atual). */
  registrar?: ReactNode;
  /** Linha destacada quando o detalhe fica ao lado (tablet). */
  selectedId?: string;
  /** Cartão de descanso na semana vazia; no tablet ele vai na coluna do detalhe. */
  descanso?: boolean;
}) {
  const week = a.week;
  return (
    <div className="flex flex-col gap-2.5">
      {a.isCurrent ? registrar : (
        <button
          type="button"
          onClick={a.backToCurrent}
          className="flex items-center gap-1.5 self-center rounded-full bg-white px-3.5 py-2 font-display text-sm font-bold text-lilac-deep shadow-card-sm"
        >
          <ArrowCounterClockwiseIcon size={16} weight="bold" />
          Voltar para esta semana
        </button>
      )}

      {!week ? null : week.items.length === 0 ? (
        descanso ? <SemanaDescanso range={weekLabel(a.start, a.today).range} /> : null
      ) : (
        groupByDay(week.items, a.today).map((g) => (
          <div key={g.day} className="flex flex-col gap-2.5">
            <p className="mt-1 text-xs font-extrabold tracking-[0.06em] text-ink-read uppercase">{g.label}</p>
            {g.items.map((item) => (
              <AtividadeLinha
                key={item.id}
                item={item}
                selected={item.id === selectedId}
                onClick={() => a.openDetail(item)}
              />
            ))}
          </div>
        ))
      )}
    </div>
  );
}

export function SemanaDescanso({ range }: { range: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-hairline px-3 py-7 text-center text-ink-read">
      <MoonStarsIcon size={30} weight="fill" className="text-lilac" />
      <b className="font-display text-base font-bold text-ink">Semana de descanso</b>
      <span className="text-sm font-semibold">Nenhuma atividade registrada de {range}.</span>
    </div>
  );
}

function AtividadeLinha({ item, selected, onClick }: { item: ActivityItem; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={selected || undefined}
      className={cn(
        "flex items-center gap-3 rounded-card bg-white p-3 text-left shadow-card-sm transition-transform active:scale-98",
        selected && "bg-pink-tint",
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-[14px] text-pink-deep",
          selected ? "bg-white" : "bg-pink-tint",
        )}
      >
        {item.kind === "session" ? (
          <BarbellIcon size={22} weight="fill" />
        ) : (
          <AtividadeIcone icon={activityKind(item.type).icon} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-extrabold text-ink">{itemLabel(item)}</span>
        <span className="truncate text-xs font-semibold text-ink-read">{itemDetail(item)}</span>
      </span>
      <span className="text-xs font-extrabold text-pink-deep">{timeOf(item.startedAt)}</span>
      <CaretRightIcon size={16} weight="bold" className="text-ink-faint" />
    </button>
  );
}

/** Cartão que abre a gaveta "Registrar atividade" (só no app, na semana atual). */
export function RegistrarAtividadeCartao({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-card bg-white p-3 text-left shadow-card-sm">
      <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-lilac text-white shadow-btn">
        <PlusIcon size={20} weight="bold" />
      </span>
      <span className="flex flex-1 flex-col">
        <b className="font-display text-base font-bold text-ink">Registrar atividade</b>
        <span className="text-xs font-semibold text-ink-read">Do Health Connect</span>
      </span>
      <CaretRightIcon size={18} weight="bold" className="text-lilac-deep" />
    </button>
  );
}
