"use client";

import { useCallback, useEffect } from "react";

import { api } from "@/lib/api";
import { useResource } from "@/lib/use-resource";

export type WaterWeekDay = { day: string; totalMl: number };

export function useAguaSemana(enabled: boolean) {
  const { data, reload } = useResource<{ days: WaterWeekDay[] }>(
    useCallback(() => api.get<{ days: WaterWeekDay[] }>("/api/water/week"), []),
    enabled,
  );

  // Voltou ao app (ex.: virou a semana): revalida, como os remédios.
  useEffect(() => {
    if (!enabled) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [enabled, reload]);

  // useResource.reload ignora `enabled`: no celular os chamadores (useCorpo) não podem buscar.
  const guardedReload = useCallback(() => {
    if (enabled) reload();
  }, [enabled, reload]);

  return { days: data?.days ?? null, reload: guardedReload };
}
