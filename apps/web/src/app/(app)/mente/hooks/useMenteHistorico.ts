"use client";

import { useCallback, useEffect, useMemo } from "react";

import { api } from "@/lib/api";
import type { Checkin } from "@/lib/api-types";
import { useResource } from "@/lib/use-resource";

/** Últimos 31 check-ins, só do tablet: no celular nada é buscado. O check-in de hoje do
 *  `useMente` entra por cima do dia de hoje, para humor/ansiedade recém-marcados aparecerem na hora. */
export function useMenteHistorico(today: Checkin | null, enabled: boolean) {
  const { data, loading, reload } = useResource<{ checkins: Checkin[] }>(
    useCallback(() => api.get<{ checkins: Checkin[] }>("/api/checkins/history?limit=31"), []),
    enabled,
  );

  // Voltou ao app (ex.: virou o dia): revalida.
  useEffect(() => {
    if (!enabled) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [enabled, reload]);

  const checkins = useMemo(() => {
    const list = data?.checkins ?? [];
    if (!today) return list;
    return [today, ...list.filter((c) => c.day !== today.day)];
  }, [data, today]);

  return { checkins, loading };
}
