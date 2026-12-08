"use client";

import { useCallback } from "react";

import { api } from "@/lib/api";
import type { RecentSession } from "@/lib/api-types";
import { useResource } from "@/lib/use-resource";

/** "Últimas sessões" é só do tablet: no celular (`enabled` false) nada é buscado. */
export function useUltimasSessoes(enabled: boolean) {
  const { data, reload } = useResource<{ sessions: RecentSession[] }>(
    useCallback(() => api.get<{ sessions: RecentSession[] }>("/api/sessions/recent?limit=3"), []),
    enabled,
  );

  // useResource.reload ignora `enabled`: no celular não pode buscar.
  const guardedReload = useCallback(() => {
    if (enabled) reload();
  }, [enabled, reload]);

  return { sessions: data?.sessions ?? [], reload: guardedReload };
}
