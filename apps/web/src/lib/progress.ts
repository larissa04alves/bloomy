export type ProgressInput = {
  water: { done: number; target: number };
  meals: { done: number; target: number };
  meds: { taken: number; total: number };
  workout: { has: boolean; done: boolean };
};

/** Soma os rituais do dia em unidades comparáveis (porção de água, refeição,
 *  remédio e treino valem 1). Treino só entra no total se existe um. */
export function progressCount(i: ProgressInput): { done: number; total: number } {
  return {
    done: i.water.done + i.meals.done + i.meds.taken + (i.workout.done ? 1 : 0),
    total: i.water.target + i.meals.target + i.meds.total + (i.workout.has ? 1 : 0),
  };
}
