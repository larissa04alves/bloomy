"use client";

import { useState } from "react";

import { Screen } from "@/components/screen";
import { WideFrame } from "@/components/tablet-layout";
import { type Meal, type MealType } from "@/lib/api-types";

import { HidratacaoSection } from "./components/HidratacaoSection";
import { MealModal } from "./components/MealModal";
import { RefeicoesSection } from "./components/RefeicoesSection";
import { RemediosSection } from "./components/RemediosSection";
import { ResumoCard } from "./components/ResumoCard";
import { WaterModal } from "./components/WaterModal";
import { useGoals } from "./hooks/useGoals";
import { useHidratacao } from "./hooks/useHidratacao";
import { useRefeicoes } from "./hooks/useRefeicoes";
import { useRemedios } from "./hooks/useRemedios";

export default function CorpoPage() {
  const { waterGoalMl, mealsTarget, waterPortionMl, portionReady } = useGoals();
  const hidr = useHidratacao(waterPortionMl);
  const ref = useRefeicoes();
  const rem = useRemedios();

  const [waterOpen, setWaterOpen] = useState(false);
  const [mealOpen, setMealOpen] = useState(false);
  const [mealType, setMealType] = useState<MealType | undefined>();
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);

  return (
    <WideFrame>
      <Screen title="Corpo" subtitle="Seu físico de hoje">
        <ResumoCard
          agua={{ done: hidr.totalMl, target: waterGoalMl }}
          refeicoes={{ done: ref.count, target: mealsTarget }}
          remedios={{ done: rem.taken, target: rem.total }}
        />

        <HidratacaoSection
          totalMl={hidr.totalMl}
          goalMl={waterGoalMl}
          portionMl={waterPortionMl}
          portionReady={portionReady}
          onAddPortion={hidr.addPortion}
          canAdd={hidr.canAdd}
          canRemove={hidr.canRemove}
          onRemoveLast={hidr.removeLast}
          onOpenModal={() => setWaterOpen(true)}
        />

        <RefeicoesSection
          meals={ref.meals}
          pendingTypes={ref.pendingTypes}
          onOpenModal={(t) => {
            setEditingMeal(null);
            setMealType(t);
            setMealOpen(true);
          }}
          onEdit={(m) => {
            setEditingMeal(m);
            setMealOpen(true);
          }}
          onDelete={ref.deleteMeal}
        />

        <RemediosSection
          intakes={rem.intakes}
          onToggle={rem.toggle}
          pill={rem.pill}
          pillSubtitle={rem.pillSubtitle}
          onTogglePill={rem.togglePill}
        />

        <WaterModal
          open={waterOpen}
          onOpenChange={setWaterOpen}
          onConfirm={hidr.addWater}
          portionMl={waterPortionMl}
          disabled={!hidr.canAdd}
        />
        <MealModal
          open={mealOpen}
          onOpenChange={setMealOpen}
          initialType={mealType}
          editing={editingMeal ? { type: editingMeal.type, items: editingMeal.items } : undefined}
          onSubmit={(input) => {
            if (editingMeal) ref.editMeal(editingMeal.id, input);
            else ref.addMeal(input);
          }}
        />
      </Screen>
    </WideFrame>
  );
}
