import "server-only";

import type { Db } from "@bloomy/db";

import { DEFAULT_GOAL_TARGETS, type WeekProgressDay } from "@/lib/api-types";
import { progressCount } from "@/lib/progress";
import { getPillToday } from "@/server/cycle/service";
import { ensureGoals } from "@/server/goals/service";
import { getMealsDay } from "@/server/meals/service";
import { getIntakesDay } from "@/server/medications/service";
import { ensureProfile } from "@/server/profile/service";
import { dayFor, weekDays } from "@/server/shared/day";
import { portions } from "@/server/shared/units";
import { getWaterDay } from "@/server/water/service";
import { listWorkouts } from "@/server/workout/service";
import { completedSessionOn } from "@/server/workout/session";

/** Progresso de cada dia da semana (seg→dom) com a mesma conta da Hoje.
 *  Metas, perfil e treinos são lidos uma vez; dia futuro não consulta nada. */
export async function weekProgress(
  db: Db,
  userId: string,
  now: Date = new Date(),
): Promise<WeekProgressDay[]> {
  const today = dayFor(now);
  const [goals, profile, workouts] = await Promise.all([
    ensureGoals(db, userId),
    ensureProfile(db, userId),
    listWorkouts(db, userId),
  ]);
  const waterGoalMl = goals.find((g) => g.domain === "water")?.target ?? DEFAULT_GOAL_TARGETS.water;
  const mealsTarget = goals.find((g) => g.domain === "meals")?.target ?? DEFAULT_GOAL_TARGETS.meals;

  return Promise.all(
    weekDays(today).map(async (day): Promise<WeekProgressDay> => {
      if (day > today) return { day, done: 0, total: 0, future: true };

      const [water, meals, intakes, pill, completed] = await Promise.all([
        getWaterDay(db, userId, day),
        getMealsDay(db, userId, day),
        getIntakesDay(db, userId, day),
        getPillToday(db, userId, day),
        completedSessionOn(db, userId, day),
      ]);

      const { done, total } = progressCount({
        water: portions(water.totalMl, waterGoalMl, profile.waterPortionMl),
        meals: { done: meals.meals.length, target: mealsTarget },
        meds: {
          taken: intakes.filter((i) => i.taken).length + (pill?.taken ? 1 : 0),
          total: intakes.length + (pill ? 1 : 0),
        },
        workout: { has: workouts.length > 0 || completed !== null, done: completed !== null },
      });
      return { day, done, total, future: false };
    }),
  );
}
