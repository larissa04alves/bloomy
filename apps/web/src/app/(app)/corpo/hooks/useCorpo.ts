"use client";

import { useCallback, useEffect, useState } from "react";

import type { Meal, MealType } from "@/lib/api-types";
import { useLayout } from "@/lib/use-layout";
import { dayFor } from "@/server/shared/day";

import { useAguaSemana } from "./useAguaSemana";
import { useGoals } from "./useGoals";
import { useHidratacao } from "./useHidratacao";
import { useRefeicoes } from "./useRefeicoes";
import { useRemedios } from "./useRemedios";

/** A Corpo inteira. A "Água na semana" é só do tablet: no celular nada dela é buscado. */
export function useCorpo() {
  const layout = useLayout();
  const { waterGoalMl, mealsTarget, waterPortionMl, portionReady } = useGoals();
  const hidr = useHidratacao(waterPortionMl);
  const ref = useRefeicoes();
  const rem = useRemedios();
  const semana = useAguaSemana(layout !== "phone");

  const [waterOpen, setWaterOpen] = useState(false);
  const [mealOpen, setMealOpen] = useState(false);
  const [mealType, setMealType] = useState<MealType | undefined>();
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);

  const { addPortion, addWater, removeLast } = hidr;
  const reloadSemana = semana.reload;
  const onAddPortion = useCallback(async () => {
    if (await addPortion()) reloadSemana();
  }, [addPortion, reloadSemana]);
  const onRemoveLast = useCallback(async () => {
    if (await removeLast()) reloadSemana();
  }, [removeLast, reloadSemana]);
  const onAddWater = useCallback(
    async (ml: number) => {
      if (await addWater(ml)) reloadSemana();
    },
    [addWater, reloadSemana],
  );

  // Tablet: voltou ao app, revalida água e refeições (remédios e a semana já se revalidam sozinhos).
  const reloadHidr = hidr.reload;
  const reloadMeals = ref.reload;
  const tablet = layout !== "phone";
  useEffect(() => {
    if (!tablet) return;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      reloadHidr();
      reloadMeals();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [tablet, reloadHidr, reloadMeals]);

  const openMeal = useCallback((type?: MealType) => {
    setEditingMeal(null);
    setMealType(type);
    setMealOpen(true);
  }, []);
  const editMeal = useCallback((meal: Meal) => {
    setEditingMeal(meal);
    setMealOpen(true);
  }, []);

  const { addMeal, editMeal: saveMealEdit } = ref;

  return {
    resumo: {
      agua: { done: hidr.totalMl, target: waterGoalMl },
      refeicoes: { done: ref.count, target: mealsTarget },
      remedios: { done: rem.taken, target: rem.total },
    },
    hidratacao: {
      totalMl: hidr.totalMl,
      goalMl: waterGoalMl,
      portionMl: waterPortionMl,
      portionReady,
      canAdd: hidr.canAdd,
      canRemove: hidr.canRemove,
      onAddPortion,
      onRemoveLast,
      onOpenModal: () => setWaterOpen(true),
    },
    aguaSemana: { days: semana.days, goalMl: waterGoalMl, today: dayFor() },
    refeicoes: {
      meals: ref.meals,
      pendingTypes: ref.pendingTypes,
      onOpenModal: openMeal,
      onEdit: editMeal,
      onDelete: ref.deleteMeal,
    },
    remedios: {
      intakes: rem.intakes,
      onToggle: rem.toggle,
      pill: rem.pill,
      pillSubtitle: rem.pillSubtitle,
      onTogglePill: rem.togglePill,
    },
    waterModal: {
      open: waterOpen,
      onOpenChange: setWaterOpen,
      onConfirm: onAddWater,
      portionMl: waterPortionMl,
      disabled: !hidr.canAdd,
    },
    mealModal: {
      open: mealOpen,
      onOpenChange: setMealOpen,
      initialType: mealType,
      editing: editingMeal ? { type: editingMeal.type, items: editingMeal.items } : undefined,
      onSubmit: (input: Parameters<typeof addMeal>[0]) => {
        if (editingMeal) saveMealEdit(editingMeal.id, input);
        else addMeal(input);
      },
    },
  };
}
