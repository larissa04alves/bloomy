"use client";

import { useCallback, useState } from "react";

import { api } from "@/lib/api";
import type { WaterDay } from "@/lib/api-types";
import { toastError } from "@/lib/toast";
import { useResource } from "@/lib/use-resource";

export function useHidratacao(portionMl: number, enabled = true) {
  const { data, loading, reload, setData } = useResource<WaterDay>(
    useCallback(() => api.get<WaterDay>("/api/water"), []),
    enabled,
  );

  // Add e remoção em voo se excluem: o servidor apaga "o último", então um POST e um
  // DELETE simultâneos podem tirar o registro errado.
  const [pendingAdds, setPendingAdds] = useState(0);
  const [removing, setRemoving] = useState(false);

  const totalMl = data?.totalMl ?? 0;

  const addWater = useCallback(
    async (ml: number): Promise<boolean> => {
      const prev = data;
      // Otimista: soma o total na hora (as gotas reagem ao totalMl)
      setData({ logs: data?.logs ?? [], totalMl: totalMl + ml });
      setPendingAdds((n) => n + 1);
      try {
        await api.post("/api/water", { ml });
        reload();
        return true;
      } catch (e) {
        if (prev) setData(prev);
        toastError(e, "Não foi possível registrar a água");
        return false;
      } finally {
        setPendingAdds((n) => n - 1);
      }
    },
    [data, totalMl, setData, reload],
  );

  const removeLast = useCallback(async (): Promise<boolean> => {
    const prev = data;
    // Otimista só quando o último registro é conhecido; logo após um add otimista
    // os logs ainda não têm a linha nova, então espera o servidor.
    const last = data?.logs[0];
    if (data && last && data.logs.reduce((s, l) => s + l.ml, 0) === totalMl) {
      setData({ logs: data.logs.slice(1), totalMl: totalMl - last.ml });
    }
    setRemoving(true);
    try {
      await api.del("/api/water/last");
      reload();
      return true;
    } catch (e) {
      if (prev) setData(prev);
      toastError(e, "Não foi possível tirar a água");
      return false;
    } finally {
      setRemoving(false);
    }
  }, [data, totalMl, setData, reload]);

  // Handler da porção mora aqui, não na page: a tela só renderiza.
  const addPortion = useCallback(() => addWater(portionMl), [addWater, portionMl]);

  return {
    totalMl,
    loading,
    canAdd: !removing,
    canRemove: totalMl > 0 && pendingAdds === 0 && !removing,
    addWater,
    addPortion,
    removeLast,
    reload,
  };
}
