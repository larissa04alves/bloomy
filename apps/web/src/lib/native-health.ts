"use client";

import { Capacitor } from "@capacitor/core";
import type { HealthDataType, Workout } from "@capgo/capacitor-health";

import type { HealthActivityInput } from "@/lib/api-types";
import { isNativeApp } from "@/lib/native";

/** Única porta para o Health Connect. O plugin entra por `import()` para o navegador
 *  nunca carregá-lo; todo caminho passa antes por `healthAvailable()`. */

// Devolve o módulo, não o plugin: o proxy do Capacitor tem um `then` falso, e uma
// promise resolvida com ele nunca termina.
const loadHealth = () => import("@capgo/capacitor-health");

const READ_TYPES: HealthDataType[] = ["workouts", "calories", "heartRate", "distance", "steps"];
const WINDOW_DAYS = 7;
const MAX_HR_SAMPLES = 60;

/** `"unsupported"` = navegador ou APK antigo sem o plugin; `"not-installed"` = aparelho
 *  sem Health Connect (ou pedindo atualização). Nunca lança. */
export async function healthAvailable(): Promise<"ok" | "not-installed" | "unsupported"> {
  if (!isNativeApp() || !Capacitor.isPluginAvailable("Health")) return "unsupported";
  try {
    const { available } = await (await loadHealth()).Health.isAvailable();
    return available ? "ok" : "not-installed";
  } catch {
    return "unsupported";
  }
}

/** Só a leitura de exercícios é obrigatória; sem calorias ou FC a atividade entra sem
 *  esses números. */
export async function ensureHealthAccess(): Promise<"granted" | "denied"> {
  const status = await (await loadHealth()).Health.requestAuthorization({ read: READ_TYPES, write: [] });
  return status.readAuthorized.includes("workouts") ? "granted" : "denied";
}

export async function openHealthSettings(): Promise<void> {
  await (await loadHealth()).Health.openHealthConnectSettings();
}

/** Últimos 7 dias, mais recente primeiro. FC, calorias e passos de cada sessão vêm da
 *  janela dela; tipo sem permissão vira `null`. */
export async function readRecentActivities(now = new Date()): Promise<HealthActivityInput[]> {
  const { Health: health } = await loadHealth();
  const { workouts } = await health.queryWorkouts({
    startDate: new Date(now.getTime() - WINDOW_DAYS * 864e5).toISOString(),
    endDate: now.toISOString(),
    limit: 200,
  });

  const sum = async (dataType: "calories" | "steps", w: Workout): Promise<number | null> => {
    try {
      const { samples } = await health.queryAggregated({
        dataType,
        startDate: w.startDate,
        endDate: w.endDate,
        bucket: "day",
        aggregation: "sum",
      });
      return samples.length ? samples.reduce((acc, s) => acc + s.value, 0) : null;
    } catch {
      return null;
    }
  };

  const heartRate = async (w: Workout): Promise<number[]> => {
    try {
      const { samples } = await health.readSamples({
        dataType: "heartRate",
        startDate: w.startDate,
        endDate: w.endDate,
        limit: 5000,
        ascending: true,
      });
      return samples.map((s) => s.value);
    } catch {
      return [];
    }
  };

  const items = await Promise.all(
    workouts.map(async (w) => {
      const [hr, kcal, steps] = await Promise.all([
        heartRate(w),
        w.totalEnergyBurned == null ? sum("calories", w) : Promise.resolve(null),
        sum("steps", w),
      ]);
      return toHealthActivityInput(w, hr, kcal, steps);
    }),
  );
  return items.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function toHealthActivityInput(
  w: Workout,
  hr: number[],
  kcalFromSamples: number | null,
  steps: number | null = null,
): HealthActivityInput {
  const kcal = w.totalEnergyBurned ?? kcalFromSamples;
  return {
    // Sem platformId, uma chave estável da origem + início ainda evita o registro repetido.
    hcId: w.platformId ?? `${w.sourceId ?? w.sourceName ?? "hc"}:${w.startDate}`,
    type: w.workoutType,
    startedAt: w.startDate,
    endedAt: w.endDate,
    kcal: kcal == null ? null : Math.round(kcal),
    hrAvg: hr.length ? Math.round(hr.reduce((a, b) => a + b, 0) / hr.length) : null,
    hrMax: hr.length ? Math.round(Math.max(...hr)) : null,
    hrSamples: reduceSamples(hr, MAX_HR_SAMPLES).map(Math.round),
    distanceM: w.totalDistance ?? null,
    steps: steps == null ? null : Math.round(steps),
    source: w.sourceName ?? null,
  };
}

/** Amostra uniforme mantendo o primeiro e o último ponto, para a curva de FC. */
export function reduceSamples(values: number[], max: number): number[] {
  if (values.length <= max) return values;
  const step = (values.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => values[Math.round(i * step)]);
}
