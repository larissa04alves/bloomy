"use client";

import {
  BarbellIcon,
  CircleNotchIcon,
  PlayIcon,
  PlusIcon,
} from "@phosphor-icons/react";

import { cn } from "@bloomy/ui/lib/utils";

import { IconChip } from "@/components/icon-chip";
import { SwipeableRow } from "@/components/swipeable-row";
import type { WorkoutWithExercises } from "@/lib/api-types";

import { formatFocuses } from "../hooks/format";

export function TreinoList({
  workouts,
  startingId,
  selectedId,
  onStart,
  onPreview,
  onEdit,
  onDelete,
  onCreate,
}: {
  workouts: WorkoutWithExercises[];
  startingId: string | null;
  /** Treino cuja prévia está ao lado (tablet). */
  selectedId?: string | null;
  onStart: (workoutId: string) => void;
  onPreview: (workout: WorkoutWithExercises) => void;
  onEdit: (workout: WorkoutWithExercises) => void;
  onDelete: (workoutId: string) => void;
  onCreate: () => void;
}) {
  if (workouts.length === 0) {
    return (
      <button
        type="button"
        onClick={onCreate}
        className="flex flex-col items-center gap-2 rounded-card border border-dashed border-hairline px-3 py-6 text-center"
      >
        <span className="grid size-10 place-items-center rounded-full bg-white text-pink-bright">
          <PlusIcon size={22} weight="bold" />
        </span>
        <span className="text-sm font-bold text-pink-deep">
          Criar primeiro treino
        </span>
        <span className="text-xs font-semibold text-ink-read">
          Toque para montar
        </span>
      </button>
    );
  }

  return (
    <section className="flex flex-col gap-2">
      {workouts.map((w) => (
        <SwipeableRow key={w.id} onEdit={() => onEdit(w)} onDelete={() => onDelete(w.id)}>
          <TreinoRow
            workout={w}
            starting={startingId === w.id}
            disabled={startingId !== null}
            selected={selectedId === w.id}
            onStart={() => onStart(w.id)}
            onPreview={() => onPreview(w)}
          />
        </SwipeableRow>
      ))}
    </section>
  );
}

/** Linha de um treino: tocar abre a prévia; o play inicia. `selected` marca o treino
 *  cuja prévia está ao lado (tablet). */
export function TreinoRow({
  workout,
  starting,
  disabled = starting,
  selected = false,
  onStart,
  onPreview,
}: {
  workout: WorkoutWithExercises;
  /** Esta linha está iniciando (mostra o spinner). */
  starting: boolean;
  /** Trava o play, p.ex. enquanto outro treino inicia. */
  disabled?: boolean;
  selected?: boolean;
  onStart: () => void;
  onPreview: () => void;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-card p-3 shadow-card-sm",
        selected ? "bg-pink-tint" : "bg-white",
      )}
    >
      <button
        type="button"
        aria-label={`Ver prévia de ${workout.name}`}
        onClick={onPreview}
        className="flex flex-1 items-center gap-3 text-left"
      >
        <IconChip tone="pink" icon={<BarbellIcon size={22} weight="fill" />} />
        <span className="flex flex-1 flex-col">
          <span className="text-sm font-bold text-ink">{workout.name}</span>
          <span className="text-xs font-semibold text-ink-read">
            {workout.exercises.length} exercícios · {formatFocuses(workout.focuses)}
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-label={`Iniciar ${workout.name}`}
        onClick={onStart}
        disabled={disabled}
        className="grid size-11 place-items-center rounded-full bg-pink-bright text-white shadow-btn disabled:cursor-default"
      >
        {starting ? (
          <CircleNotchIcon size={20} weight="bold" className="animate-spin" />
        ) : (
          <PlayIcon size={20} weight="fill" />
        )}
      </button>
    </div>
  );
}
