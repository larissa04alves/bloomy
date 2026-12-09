"use client";

import { BottomSheet } from "@/components/bottom-sheet";

import type { Atividades } from "../hooks/useAtividades";
import { AtividadeDetalhe, detalheCabecalho } from "./AtividadeDetalhe";
import { AtividadeIcone } from "./AtividadeIcone";

/** Detalhe de uma linha da aba Atividades, na gaveta (celular). */
export function DetalheAtividadeSheet({ atividades: a }: { atividades: Atividades }) {
  const head = a.detail ? detalheCabecalho(a.detail, a.today) : null;
  return (
    <BottomSheet
      open={a.selected !== null}
      onOpenChange={(open) => {
        if (!open) a.closeDetail();
      }}
      title={head?.title ?? "Carregando…"}
      subtitle={head?.subtitle}
      tone="pink"
      icon={<AtividadeIcone icon={head?.icon ?? "generic"} size={18} />}
    >
      {a.detail ? (
        <AtividadeDetalhe detail={a.detail} onRemove={a.remove} onUnlink={a.unlink} />
      ) : (
        <div className="h-40 animate-pulse rounded-[18px] bg-lilac-tint-soft" />
      )}
    </BottomSheet>
  );
}
