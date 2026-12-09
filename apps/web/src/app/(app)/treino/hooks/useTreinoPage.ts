"use client";

import { useCallback, useEffect, useState } from "react";

import type { WorkoutWithExercises } from "@/lib/api-types";
import { useLayout } from "@/lib/use-layout";

import type { TreinoAba } from "../components/CapaTreino";
import { tabletSelection } from "./atividades";
import { useAtividades } from "./useAtividades";
import { useBackStack, useDropStaleLayers } from "./useBackStack";
import { useRegistrarAtividade } from "./useRegistrarAtividade";
import { useSessao } from "./useSessao";
import { useTreinos } from "./useTreinos";
import { useUltimasSessoes } from "./useUltimasSessoes";

/** A tela Treino inteira: abas Treinos e Atividades, sessão, lista, prévia (sheet no
 *  celular, painel no tablet) e modal. */
export function useTreinoPage() {
  const layout = useLayout();
  const tablet = layout !== "phone";
  const sessao = useSessao();
  const treinos = useTreinos();
  const ultimas = useUltimasSessoes(tablet);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkoutWithExercises | undefined>(undefined);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [aba, setAba] = useState<TreinoAba>("treinos");
  const atividades = useAtividades(true, treinos.reload);
  const registrar = useRegistrarAtividade(() => {
    atividades.reload();
    treinos.reload();
  });

  // Ao ir de tablet para celular (split screen) a seleção some, senão o sheet abriria sozinho.
  const [prevTablet, setPrevTablet] = useState(tablet);
  if (prevTablet !== tablet) {
    setPrevTablet(tablet);
    if (!tablet) {
      setPreviewingId(null);
      atividades.closeDetail();
    }
  }

  // Derivado da lista para não ficar velho após editar ou excluir; no tablet cai no primeiro.
  const selected = treinos.workouts.find((w) => w.id === previewingId) ?? null;
  const previewing = selected ?? (tablet ? (treinos.workouts[0] ?? null) : null);

  // No celular a prévia é uma camada: o voltar fecha o sheet em vez de sair.
  // No tablet ela é um painel, não há camada para o voltar engolir. As gavetas da aba
  // Atividades (detalhe, semanas) também são camada; só uma fica aberta por vez.
  // No tablet o detalhe é coluna: abre na atividade mais recente da semana e some na
  // semana vazia. No celular ele é gaveta e só abre com o toque.
  const { week: semana, loading: carregandoSemana, openDetail, closeDetail: fecharDetalhe } = atividades;
  const selecionadaId = atividades.selected?.id ?? null;
  useEffect(() => {
    if (!tablet || aba !== "atividades") return;
    const next = tabletSelection(semana, selecionadaId, carregandoSemana);
    if (next.action === "close") fecharDetalhe();
    if (next.action === "open") void openDetail(next.item);
  }, [tablet, aba, semana, selecionadaId, carregandoSemana, openDetail, fecharDetalhe]);

  const sheetOpen =
    (!tablet && atividades.selected !== null) || atividades.pickerOpen || registrar.isOpen;
  const { closeDetail, closePicker } = atividades;
  const closeRegistrar = registrar.close;
  useBackStack(
    (!tablet && previewing ? 1 : 0) + (sheetOpen ? 1 : 0),
    useCallback(() => {
      closeDetail();
      closePicker();
      closeRegistrar();
      setPreviewingId(null);
    }, [closeDetail, closePicker, closeRegistrar]),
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
    aba,
    setAba,
    atividades,
    registrar,
    layout,
    openCreate,
    openEdit,
  };
}
