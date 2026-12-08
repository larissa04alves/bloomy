"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useRefeicoes } from "@/app/(app)/corpo/hooks/useRefeicoes";
import { useRemedios } from "@/app/(app)/corpo/hooks/useRemedios";
import type { MealItem, MealType } from "@/lib/api-types";

import { brTime, buildTimeline, type TimelineItem } from "./timeline";

/** Linha do dia da Hoje no tablet. `onChanged` roda depois de cada registro bem-sucedido
 *  (a Hoje recarrega o anel e a semana). */
export function useLinhaDoDia(enabled: boolean, onChanged: () => void) {
  const rem = useRemedios(enabled);
  const ref = useRefeicoes(enabled);

  // Relógio por minuto: "atrasado" e "agora" mudam com a hora, sem novo fetch.
  const [now, setNow] = useState(() => brTime(new Date()));
  useEffect(() => {
    if (!enabled) return;
    setNow(brTime(new Date()));
    const id = setInterval(() => setNow(brTime(new Date())), 60_000);
    return () => clearInterval(id);
  }, [enabled]);

  const items = useMemo(
    () =>
      buildTimeline({
        intakes: rem.intakes,
        pill: rem.pill,
        meals: ref.meals,
        pendingTypes: ref.pendingTypes,
        now,
      }),
    [rem.intakes, rem.pill, ref.meals, ref.pendingTypes, now],
  );
  const doneCount = items.filter((i) => i.status === "done").length;

  const [mealOpen, setMealOpen] = useState(false);
  const [mealType, setMealType] = useState<MealType | undefined>();
  const openMeal = useCallback((type?: MealType) => {
    setMealType(type);
    setMealOpen(true);
  }, []);

  const { toggle, togglePill } = rem;

  const { addMeal } = ref;

  const act = useCallback(
    async (item: TimelineItem) => {
      if (item.kind === "meal") return openMeal(item.mealType);
      const ok = item.kind === "pill" ? await togglePill() : item.slot ? await toggle(item.slot) : false;
      if (ok) onChanged();
    },
    [openMeal, toggle, togglePill, onChanged],
  );

  const submitMeal = useCallback(
    async (input: { type: MealType; items: MealItem[] }) => {
      if (await addMeal(input)) onChanged();
    },
    [addMeal, onChanged],
  );

  return {
    items,
    loading: rem.loading || ref.loading,
    reloadMeals: ref.reload,
    doneCount,
    act,
    openMeal,
    mealModal: { open: mealOpen, onOpenChange: setMealOpen, initialType: mealType, onSubmit: submitMeal },
  };
}
