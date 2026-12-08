"use client";

import { useEffect } from "react";

import { useLayout } from "@/lib/use-layout";

import { useCalendario } from "../calendario/hooks/useCalendario";
import { useCiclo } from "./useCiclo";

/** A tela do Ciclo. O mês do calendário é só do tablet: no celular nada dele é buscado. */
export function useCicloPage() {
  const c = useCiclo();
  const tablet = useLayout() !== "phone";
  const cal = useCalendario(c, tablet);
  const { retryMonth } = cal;

  // Como o useCiclo, o mês revalida ao voltar à aba: senão o RegistroSheet abre com `initial` velho.
  useEffect(() => {
    if (!tablet) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") retryMonth();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [tablet, retryMonth]);
  return { c, cal };
}
