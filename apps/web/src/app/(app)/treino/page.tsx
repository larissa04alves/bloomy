"use client";

import { PlusIcon } from "@phosphor-icons/react";

import { BicepsFlexedIcon } from "@/components/icons/biceps-flexed";
import { LoadingOverlay } from "@/components/loading-overlay";
import { Screen } from "@/components/screen";
import { ByLayout, Column, Columns, WideFrame } from "@/components/tablet-layout";

import { PreviaPainel } from "./components/PreviaPainel";
import { PreviaTreino } from "./components/PreviaTreino";
import { ResumoTreinoCard } from "./components/ResumoTreinoCard";
import { SessaoAtiva } from "./components/SessaoAtiva";
import { TreinoList } from "./components/TreinoList";
import { TreinoModal } from "./components/TreinoModal";
import { UltimasSessoes } from "./components/UltimasSessoes";
import { useTreinoPage } from "./hooks/useTreinoPage";

export default function TreinoPage() {
  const {
    sessao,
    treinos,
    ultimas,
    previewing,
    selectedId,
    setPreviewingId,
    closePreview,
    startPreviewed,
    exitSessao,
    modal,
    openCreate,
    openEdit,
  } = useTreinoPage();

  if (sessao.detail) {
    const workoutName =
      treinos.workouts.find((w) => w.id === sessao.detail!.session.workoutId)
        ?.name ?? "Treino";
    return (
      <div className="mx-auto flex w-full max-w-105 flex-1 flex-col">
        <SessaoAtiva sessao={sessao} workoutName={workoutName} onExit={exitSessao} />
      </div>
    );
  }

  const resumo = treinos.summary ? <ResumoTreinoCard summary={treinos.summary} /> : null;

  const lista = (
    <>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-ink">Seus treinos</h2>
        {treinos.workouts.length > 0 ? (
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1 text-sm font-bold text-pink-deep"
          >
            <PlusIcon size={16} weight="bold" /> Novo treino
          </button>
        ) : null}
      </div>

      {treinos.loading && treinos.workouts.length === 0 ? null : (
        <TreinoList
          workouts={treinos.workouts}
          startingId={sessao.startingId}
          selectedId={selectedId}
          onStart={sessao.start}
          onPreview={setPreviewingId}
          onEdit={openEdit}
          onDelete={treinos.remove}
          onCreate={openCreate}
        />
      )}
    </>
  );

  const painel = previewing ? (
    <PreviaPainel
      workout={previewing}
      starting={sessao.startingId !== null}
      onStart={startPreviewed}
    />
  ) : null;

  const sessoes = <UltimasSessoes sessions={ultimas} />;

  return (
    <WideFrame>
      <Screen title="Treino" subtitle="Escolha o treino de hoje">
        <ByLayout
          phone={
            <>
              {resumo}
              {lista}
              <PreviaTreino
                workout={previewing}
                starting={sessao.startingId !== null}
                onOpenChange={(open) => {
                  if (!open) closePreview();
                }}
                onStart={startPreviewed}
              />
            </>
          }
          portrait={
            <>
              {resumo}
              <Columns className="grid-cols-2">
                <Column>
                  {lista}
                  {sessoes}
                </Column>
                <Column>{painel}</Column>
              </Columns>
            </>
          }
          landscape={
            <Columns className="grid-cols-3">
              <Column>
                {resumo}
                {lista}
              </Column>
              <Column>{painel}</Column>
              <Column>{sessoes}</Column>
            </Columns>
          }
        />

        <TreinoModal
          open={modal.open}
          onOpenChange={modal.setOpen}
          editing={modal.editing}
          onSubmit={modal.submit}
        />

        {treinos.creating ? (
          <LoadingOverlay label="Criando treino…">
            <BicepsFlexedIcon animate size={40} className="text-pink-bright" />
          </LoadingOverlay>
        ) : null}
      </Screen>
    </WideFrame>
  );
}
