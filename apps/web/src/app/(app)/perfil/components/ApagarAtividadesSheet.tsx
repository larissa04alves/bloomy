"use client";

import { TrashIcon } from "@phosphor-icons/react";

import { BottomSheet } from "@/components/bottom-sheet";

export function ApagarAtividadesSheet({
  open,
  onOpenChange,
  deleting,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deleting: boolean;
  onDelete: () => void;
}) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Apagar atividades importadas?"
      tone="coral"
      icon={<TrashIcon size={20} weight="fill" />}
      footer={
        <div className="flex flex-col gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={onDelete}
            className="w-full rounded-full bg-coral py-3.5 font-display font-bold text-white disabled:opacity-60"
          >
            {deleting ? "Apagando…" : "Apagar atividades"}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onOpenChange(false)}
            className="w-full rounded-full bg-lilac-tint py-3.5 font-display font-bold text-lilac-deep disabled:opacity-60"
          >
            Cancelar
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-2 text-sm font-semibold text-ink-read">
        <p>
          Apaga do Bloomy as atividades que vieram do Health Connect. Os treinos que você fez no Bloomy
          continuam, só sem as calorias do relógio. Não dá pra desfazer.
        </p>
        <p>
          Nada é apagado no Health Connect. Para o Bloomy parar de ler seus exercícios, tire a
          permissão nas configurações do Android, em Health Connect.
        </p>
      </div>
    </BottomSheet>
  );
}
