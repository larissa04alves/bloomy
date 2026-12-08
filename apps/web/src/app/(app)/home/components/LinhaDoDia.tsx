"use client";

import {
  CheckCircleIcon,
  CheckIcon,
  CircleIcon,
  DropIcon,
  FlowerLotusIcon,
  ForkKnifeIcon,
  PillIcon,
  PlusIcon,
} from "@phosphor-icons/react";

import { cn } from "@bloomy/ui/lib/utils";

import { MEAL_ICONS } from "@/app/(app)/corpo/components/RefeicoesSection";
import { IconChip } from "@/components/icon-chip";

import type { TimelineItem } from "../hooks/timeline";

/** Remédios, refeições e pílula do dia por horário, com registro direto. */
export function LinhaDoDia({
  items,
  loading,
  doneCount,
  onAct,
  onWater,
  onMeal,
}: {
  items: TimelineItem[];
  loading: boolean;
  doneCount: number;
  onAct: (item: TimelineItem) => void;
  onWater: () => void;
  onMeal: () => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold text-ink">
        Linha do dia
        {items.length > 0 && (
          <span className="ml-1 text-xs font-bold text-ink-soft">
            {doneCount} de {items.length} feitos
          </span>
        )}
      </h2>

      <div className="flex flex-col gap-1 rounded-card-lg bg-white p-3 shadow-card">
        {items.length === 0 ? (
          !loading && <p className="px-2 py-2.5 text-sm font-semibold text-ink-read">Nada com horário hoje</p>
        ) : (
          items.map((item) => <Row key={item.key} item={item} onAct={onAct} />)
        )}

        <div className="mt-1 flex flex-wrap items-center gap-2 border-t border-hairline-soft px-2 pt-3">
          <span className="text-xs font-bold text-ink-soft">Registrar fora do horário:</span>
          <button
            type="button"
            onClick={onWater}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-lilac-deep"
          >
            <DropIcon size={14} weight="fill" /> Água
          </button>
          <button
            type="button"
            onClick={onMeal}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-green-deep"
          >
            <ForkKnifeIcon size={14} weight="fill" /> Refeição
          </button>
        </div>
      </div>
    </section>
  );
}

function Row({ item, onAct }: { item: TimelineItem; onAct: (item: TimelineItem) => void }) {
  const { status } = item;
  const MealIcon = item.mealType ? MEAL_ICONS[item.mealType] : null;
  const chip =
    item.kind === "med" ? (
      <IconChip tone="coral" icon={<PillIcon size={22} weight="fill" />} />
    ) : item.kind === "pill" ? (
      <IconChip tone="peach" icon={<FlowerLotusIcon size={22} weight="fill" />} />
    ) : (
      MealIcon && <IconChip tone="green" icon={<MealIcon size={22} weight="fill" />} />
    );

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-control px-2 py-2.5",
        status === "now" && "bg-lilac-tint-soft",
      )}
    >
      <span
        className={cn(
          "w-10 shrink-0 text-xs font-extrabold",
          status === "now" ? "text-lilac-deep" : status === "late" ? "text-coral" : "text-ink-faint",
        )}
      >
        {item.time}
      </span>
      {chip}
      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={cn(
            "flex items-center gap-1.5 text-sm font-bold",
            status === "done" ? "text-ink-soft line-through decoration-ink-faint" : "text-ink",
          )}
        >
          {item.title}
          {status === "now" && (
            <span className="rounded-full bg-lilac px-1.5 py-px text-xs font-extrabold text-white">
              agora
            </span>
          )}
        </span>
        <span
          className={cn(
            "truncate text-xs font-semibold",
            status === "late" ? "text-coral" : "text-ink-read",
          )}
        >
          {item.subtitle}
        </span>
      </div>
      <Action item={item} onAct={onAct} />
    </div>
  );
}

function Action({ item, onAct }: { item: TimelineItem; onAct: (item: TimelineItem) => void }) {
  const act = () => onAct(item);

  if (item.status === "done") {
    const check = <CheckCircleIcon size={24} weight="fill" className="text-green-deep" />;
    // Refeição feita se edita na Corpo; remédio e pílula desmarcam aqui, como na Corpo.
    if (item.kind === "meal") return <span className="shrink-0">{check}</span>;
    return (
      <button type="button" aria-label={`Desmarcar ${item.title}`} onClick={act} className="shrink-0">
        {check}
      </button>
    );
  }

  if (item.kind === "pill") {
    return (
      <button type="button" aria-label="Marcar pílula" onClick={act} className="shrink-0">
        <CircleIcon size={24} className="text-control-off" />
      </button>
    );
  }

  const isMed = item.kind === "med";
  const solid = isMed || item.status === "now";
  return (
    <button
      type="button"
      aria-label={isMed ? `Tomar ${item.title}` : `Registrar ${item.title}`}
      onClick={act}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold",
        isMed && "bg-coral text-white",
        !isMed && (solid ? "bg-green-mid text-white" : "bg-white text-green-deep shadow-card-sm"),
      )}
    >
      {isMed ? <CheckIcon size={13} weight="bold" /> : <PlusIcon size={13} weight="bold" />}
      {isMed ? "Tomar" : "Registrar"}
    </button>
  );
}
