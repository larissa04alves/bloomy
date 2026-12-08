"use client";

import { BarbellIcon, CircleNotchIcon } from "@phosphor-icons/react";

import { IconChip } from "@/components/icon-chip";
import type { WorkoutWithExercises } from "@/lib/api-types";

import { PreviaExercicios } from "./PreviaTreino";

/** Prévia do treino ao lado da lista (tablet): o mesmo conteúdo do sheet do celular. */
export function PreviaPainel({
  workout,
  starting,
  onStart,
}: {
  workout: WorkoutWithExercises;
  starting: boolean;
  onStart: () => void;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-card-lg bg-white p-4 shadow-card">
      <div className="flex items-center gap-3">
        <IconChip tone="pink" icon={<BarbellIcon size={22} weight="fill" />} />
        <h2 className="font-display text-lg font-bold text-ink">{workout.name}</h2>
      </div>
      <PreviaExercicios workout={workout} />
      <button
        type="button"
        onClick={onStart}
        disabled={starting}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-pink-bright py-3.5 font-display font-bold text-white shadow-btn disabled:opacity-60"
      >
        {starting ? <CircleNotchIcon size={18} weight="bold" className="animate-spin" /> : null}
        Iniciar treino
      </button>
    </section>
  );
}
