"use client";

import { cn } from "@bloomy/ui/lib/utils";

import type { WorkoutSummary } from "@/lib/api-types";

import type { Atividades } from "../hooks/useAtividades";
import {
  AbasBotoes,
  DiasAtividades,
  DiasTreinos,
  FogoSequencia,
  NavSemana,
  TituloTreinos,
  type TreinoAba,
} from "./CapaTreino";

/** Cabeçalho do tablet: uma faixa colorida com o título (ou a semana) e os dias à
 *  esquerda e as abas à direita. */
export function FaixaTreino({
  aba,
  onAba,
  summary,
  atividades,
  portrait,
}: {
  aba: TreinoAba;
  onAba: (aba: TreinoAba) => void;
  summary: WorkoutSummary | null;
  atividades: Atividades;
  portrait: boolean;
}) {
  const lilac = aba === "atividades";
  return (
    <div
      className={cn(
        "relative -mx-5.5 -mt-6 flex items-center overflow-hidden rounded-b-sheet transition-colors duration-300",
        portrait ? "gap-3.5 px-5 py-4.5" : "gap-5 px-6 py-5",
        lilac ? "bg-lilac-tint" : "bg-pink-tint",
      )}
    >
      <span
        className={cn(
          "absolute -top-22.5 -right-15 size-65 rounded-full opacity-30 transition-colors duration-300",
          lilac ? "bg-lilac" : "bg-pink",
        )}
      />
      <div className="relative flex flex-col gap-2.5">
        {lilac ? (
          <>
            <NavSemana atividades={atividades} />
            <DiasAtividades atividades={atividades} className={portrait ? "gap-1.5" : undefined} />
          </>
        ) : (
          <>
            <div className="flex items-end gap-3.5">
              <TituloTreinos today={atividades.today} />
              <FogoSequencia summary={summary} />
            </div>
            <DiasTreinos summary={summary} today={atividades.today} className={portrait ? "gap-1.5" : undefined} />
          </>
        )}
      </div>
      <div
        className={cn(
          "relative ml-auto grid shrink-0 grid-cols-2 rounded-[22px] bg-white p-1.25 shadow-card-sm",
          portrait ? "w-75" : "w-100",
        )}
      >
        <AbasBotoes aba={aba} onAba={onAba} summary={summary} atividades={atividades} />
      </div>
    </div>
  );
}
