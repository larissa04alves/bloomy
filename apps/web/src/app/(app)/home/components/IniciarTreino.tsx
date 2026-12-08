import Link from "next/link";

import { TreinoRow } from "@/app/(app)/treino/components/TreinoList";
import type { WorkoutWithExercises } from "@/lib/api-types";

/** Atalho para começar qualquer treino pela Hoje; some sem treinos. */
export function IniciarTreino({
  workouts,
  startingId,
  onStart,
  onOpen,
}: {
  workouts: WorkoutWithExercises[];
  startingId: string | null;
  onStart: (id: string) => void;
  onOpen: () => void;
}) {
  if (workouts.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-ink">Iniciar um treino</h2>
        <Link href="/treino" className="text-xs font-bold text-pink-deep">
          Ver todos
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        {workouts.map((w) => (
          <TreinoRow
            key={w.id}
            workout={w}
            starting={startingId === w.id}
            disabled={startingId !== null}
            onStart={() => onStart(w.id)}
            onPreview={onOpen}
          />
        ))}
      </div>
    </section>
  );
}
