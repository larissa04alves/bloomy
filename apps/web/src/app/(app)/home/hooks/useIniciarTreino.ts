"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { useTreinos } from "@/app/(app)/treino/hooks/useTreinos";
import { api, ApiError } from "@/lib/api";
import { toastError } from "@/lib/toast";

/** "Iniciar um treino" da Hoje no tablet: os 3 primeiros treinos; o play abre a sessão na aba Treino. */
export function useIniciarTreino(enabled: boolean) {
  const router = useRouter();
  const { workouts } = useTreinos(enabled);
  const [startingId, setStartingId] = useState<string | null>(null);

  const start = useCallback(
    async (id: string) => {
      setStartingId(id);
      try {
        await api.post(`/api/workouts/${id}/sessions`);
        router.push("/treino");
      } catch (e) {
        // 409 = já existe sessão ativa: a aba Treino mostra ela.
        if (e instanceof ApiError && e.status === 409) router.push("/treino");
        else toastError(e, "Não foi possível iniciar o treino");
      } finally {
        setStartingId(null);
      }
    },
    [router],
  );

  const openList = useCallback(() => router.push("/treino"), [router]);

  return { workouts: workouts.slice(0, 3), startingId, start, openList };
}
