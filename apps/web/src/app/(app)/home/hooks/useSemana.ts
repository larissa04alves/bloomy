"use client";

import { useCallback, useEffect } from "react";

import { api } from "@/lib/api";
import type { WeekProgressDay } from "@/lib/api-types";
import { useResource } from "@/lib/use-resource";

export function useSemana() {
  const { data, error, reload } = useResource<{ days: WeekProgressDay[] }>(
    useCallback(() => api.get<{ days: WeekProgressDay[] }>("/api/today/week"), []),
  );

  // Voltou ao app (ex.: segunda de manhã): a semana pode ter virado.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  return { days: data?.days ?? null, weekError: error !== null && !data, reload };
}
