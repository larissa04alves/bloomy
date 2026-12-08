"use client";

import { useCallback, useEffect, useState } from "react";

import type { WorkoutWithExercises } from "@/lib/api-types";
import { useLayout } from "@/lib/use-layout";

import { useBackStack, useDropStaleLayers } from "./useBackStack";
import { useSessao } from "./useSessao";
import { useTreinos } from "./useTreinos";
import { useUltimasSessoes } from "./useUltimasSessoes";

/** A tela Treino inteira: sessão, lista, prévia (sheet no celular, painel no tablet) e modal. */
export function useTreinoPage() {
  const layout = useLayout();
  const tablet = layout !== "phone";
  const sessao = useSessao();
  const treinos = useTreinos();
  const ultimas = useUltimasSessoes(tablet);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkoutWithExercises | undefined>(undefined);
  const [previewingId, setPreviewingId] = useState<string | null>(null);

  // Ao ir de tablet para celular (split screen) a seleção some, senão o sheet abriria sozinho.
  const [prevTablet, setPrevTablet] = useState(tablet);
  if (prevTablet !== tablet) {
    setPrevTablet(tablet);
    if (!tablet) setPreviewingId(null);
  }

  // Derivado da lista para não ficar velho após editar ou excluir; no tablet cai no primeiro.
  const selected = treinos.workouts.find((w) => w.id === previewingId) ?? null;
  const previewing = selected ?? (tablet ? (treinos.workouts[0] ?? null) : null);

  // No celular a prévia é uma camada: o voltar fecha o sheet em vez de sair.
  // No tablet ela é um painel, não há camada para o voltar engolir.
  useBackStack(
    !tablet && previewing ? 1 : 0,
    useCallback(() => setPreviewingId(null), []),
  );
  useDropStaleLayers();

  useEffect(() => {
    if (!tablet) return;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      treinos.reload();
      ultimas.reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [tablet, treinos.reload, ultimas.reload]);

  const openCreate = () => {
    setEditing(undefined);
    setModalOpen(true);
  };
  const openEdit = (w: WorkoutWithExercises) => {
    setEditing(w);
    setModalOpen(true);
  };

  const startPreviewed = async () => {
    if (!previewing) return;
    if ((await sessao.start(previewing.id)) && !tablet) setPreviewingId(null);
  };

  const exitSessao = () => {
    sessao.reset();
    treinos.reload(); // o card semanal foi buscado à parte — recarrega
    ultimas.reload();
  };

  const submitTreino = (input: Parameters<typeof treinos.create>[0]) => {
    if (editing) treinos.edit(editing.id, input);
    else treinos.create(input);
  };

  return {
    sessao,
    treinos,
    ultimas: ultimas.sessions,
    previewing,
    selectedId: tablet ? previewing?.id : undefined,
    setPreviewingId: (w: WorkoutWithExercises) => setPreviewingId(w.id),
    closePreview: () => window.history.back(),
    startPreviewed,
    exitSessao,
    modal: { open: modalOpen, setOpen: setModalOpen, editing, submit: submitTreino },
    openCreate,
    openEdit,
  };
}
