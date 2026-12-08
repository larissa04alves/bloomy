"use client";

import { useCallback, useEffect, useState } from "react";

import { useGoals } from "@/app/(app)/corpo/hooks/useGoals";
import { useHidratacao } from "@/app/(app)/corpo/hooks/useHidratacao";
import { useLayout } from "@/lib/use-layout";

import { useHome } from "./useHome";
import { useIniciarTreino } from "./useIniciarTreino";
import { useLinhaDoDia } from "./useLinhaDoDia";
import { useSemana } from "./useSemana";

/** A Hoje inteira. Os cards só do tablet (Linha do dia, Hidratação, Iniciar um treino)
 *  ficam desligados no celular: lá nada disso é buscado. */
export function useHoje() {
  const layout = useLayout();
  const enabled = layout !== "phone";

  const home = useHome();
  const { days, weekError, reload: reloadWeek } = useSemana();
  const reloadToday = home.reload;

  // Registro feito na Hoje muda o anel e a semana: recarrega os dois.
  const onChanged = useCallback(() => {
    reloadToday();
    reloadWeek();
  }, [reloadToday, reloadWeek]);

  const linha = useLinhaDoDia(enabled, onChanged);
  const treinos = useIniciarTreino(enabled);

  const { waterGoalMl, waterPortionMl, portionReady } = useGoals(enabled);
  const hidr = useHidratacao(waterPortionMl, enabled);
  const [waterOpen, setWaterOpen] = useState(false);
  const { addWater, addPortion, removeLast } = hidr;

  const onAddPortion = useCallback(async () => {
    if (await addPortion()) onChanged();
  }, [addPortion, onChanged]);
  const onRemoveLast = useCallback(async () => {
    if (await removeLast()) onChanged();
  }, [removeLast, onChanged]);
  const onAddWater = useCallback(
    async (ml: number) => {
      if (await addWater(ml)) onChanged();
    },
    [addWater, onChanged],
  );
  // Voltou ao app: revalida refeições e água (remédios já se revalidam sozinhos).
  const reloadMeals = linha.reloadMeals;
  const reloadHidr = hidr.reload;
  useEffect(() => {
    if (!enabled) return;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      reloadMeals();
      reloadHidr();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [enabled, reloadMeals, reloadHidr]);

  const openWater = useCallback(() => setWaterOpen(true), []);

  return {
    ...home,
    days,
    weekError,
    linha,
    treinos,
    hidratacao: {
      totalMl: hidr.totalMl,
      goalMl: waterGoalMl,
      portionMl: waterPortionMl,
      portionReady,
      canAdd: hidr.canAdd,
      canRemove: hidr.canRemove,
      onAddPortion,
      onRemoveLast,
      onOpenModal: openWater,
    },
    waterModal: {
      open: waterOpen,
      onOpenChange: setWaterOpen,
      onConfirm: onAddWater,
      portionMl: waterPortionMl,
      disabled: !hidr.canAdd,
    },
    openWater,
  };
}
