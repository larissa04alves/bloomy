/** Rótulo PT e ícone de cada `workoutType` do Health Connect. Client-safe: a Hoje
 *  (servidor) e a tela Treino usam o mesmo mapa. Não existe tipo "CrossFit": o relógio
 *  grava `crossTraining` ou HIIT. */

export type ActivityIconKey = "lightning" | "run" | "walk" | "barbell" | "bike" | "swim" | "generic";

type ActivityKind = { label: string; icon: ActivityIconKey };

const KINDS: Record<string, ActivityKind> = {
  crossTraining: { label: "CrossFit", icon: "lightning" },
  highIntensityIntervalTraining: { label: "HIIT", icon: "lightning" },
  bootCamp: { label: "Funcional", icon: "lightning" },
  calisthenics: { label: "Calistenia", icon: "lightning" },
  mixedCardio: { label: "Cardio", icon: "lightning" },
  running: { label: "Corrida", icon: "run" },
  runningTreadmill: { label: "Esteira", icon: "run" },
  walking: { label: "Caminhada", icon: "walk" },
  hiking: { label: "Trilha", icon: "walk" },
  strengthTraining: { label: "Musculação", icon: "barbell" },
  weightlifting: { label: "Musculação", icon: "barbell" },
  traditionalStrengthTraining: { label: "Musculação", icon: "barbell" },
  functionalStrengthTraining: { label: "Funcional", icon: "barbell" },
  cycling: { label: "Bicicleta", icon: "bike" },
  bikingStationary: { label: "Bicicleta ergométrica", icon: "bike" },
  swimming: { label: "Natação", icon: "swim" },
  swimmingPool: { label: "Natação", icon: "swim" },
  swimmingOpenWater: { label: "Natação", icon: "swim" },
  yoga: { label: "Yoga", icon: "generic" },
  pilates: { label: "Pilates", icon: "generic" },
  dance: { label: "Dança", icon: "generic" },
  dancing: { label: "Dança", icon: "generic" },
  elliptical: { label: "Elíptico", icon: "generic" },
  rowingMachine: { label: "Remo", icon: "generic" },
  stretching: { label: "Alongamento", icon: "generic" },
};

const UNKNOWN: ActivityKind = { label: "Atividade", icon: "generic" };

export function activityKind(type: string): ActivityKind {
  return KINDS[type] ?? UNKNOWN;
}
