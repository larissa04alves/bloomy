"use client";

import { BellRingingIcon, SneakerMoveIcon, TimerIcon, TrashIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { IconChip } from "@/components/icon-chip";
import { ToggleSwitch } from "@/components/toggle-switch";

function TreinoCard({
  icon,
  title,
  subtitle,
  checked,
  onToggle,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-card bg-white p-4 shadow-card">
      <IconChip tone="pink" icon={icon} size="lg" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-display text-base font-bold text-ink">{title}</span>
        <span className="truncate text-xs font-semibold text-ink-read">{subtitle}</span>
      </div>
      <ToggleSwitch checked={checked} onCheckedChange={onToggle} label={title} />
    </div>
  );
}

export function TreinoSection({
  autoRest,
  onAutoRestChange,
  restAlert,
  onRestAlertChange,
  onDeleteActivities,
}: {
  autoRest: boolean;
  onAutoRestChange: (next: boolean) => void;
  restAlert: boolean;
  onRestAlertChange: (next: boolean) => void;
  onDeleteActivities: () => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold text-ink">Treino</h2>
      <TreinoCard
        icon={<TimerIcon size={22} weight="fill" />}
        title="Descanso automático"
        subtitle="inicia o descanso ao marcar a série"
        checked={autoRest}
        onToggle={onAutoRestChange}
      />
      <TreinoCard
        icon={<BellRingingIcon size={22} weight="fill" />}
        title="Aviso de fim do descanso"
        subtitle="som + notificação"
        checked={restAlert}
        onToggle={onRestAlertChange}
      />
      <div className="flex flex-col rounded-card bg-white p-2 shadow-card">
        <div className="flex items-center gap-3 p-2">
          <IconChip tone="lilac" icon={<SneakerMoveIcon size={22} weight="fill" />} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="font-display text-base font-bold text-ink">Atividades do Health Connect</span>
            <span className="truncate text-xs font-semibold text-ink-read">registradas pela aba Treino</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onDeleteActivities}
          className="flex w-full items-center gap-3 rounded-control px-2 py-3 text-left text-sm font-bold text-ink-read"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-[14px] bg-lilac-tint-soft text-ink-read">
            <TrashIcon size={18} weight="fill" />
          </span>
          Apagar atividades importadas
        </button>
      </div>
    </section>
  );
}
