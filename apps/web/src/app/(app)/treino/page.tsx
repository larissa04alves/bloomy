"use client";

import { PlusIcon } from "@phosphor-icons/react";

import { BicepsFlexedIcon } from "@/components/icons/biceps-flexed";
import { LoadingOverlay } from "@/components/loading-overlay";
import { ByLayout, Column, Columns, WideFrame } from "@/components/tablet-layout";

import { AtividadesSemana, RegistrarAtividadeCartao, SemanaDescanso } from "./components/AtividadesSemana";
import { DetalhePainel } from "./components/AtividadeDetalhe";
import { CaloriasPorDia } from "./components/CaloriasPorDia";
import { CapaTreino } from "./components/CapaTreino";
import { DetalheAtividadeSheet } from "./components/DetalheAtividadeSheet";
import { EscolherSemanaSheet } from "./components/EscolherSemanaSheet";
import { FaixaTreino } from "./components/FaixaTreino";
import { PreviaPainel } from "./components/PreviaPainel";
import { PreviaTreino } from "./components/PreviaTreino";
import { RegistrarAtividadeSheet } from "./components/RegistrarAtividadeSheet";
import { SessaoAtiva } from "./components/SessaoAtiva";
import { MaisPraticou, SuaSemana } from "./components/SuaSemana";
import { TreinoList } from "./components/TreinoList";
import { TreinoModal } from "./components/TreinoModal";
import { UltimasSessoes } from "./components/UltimasSessoes";
import { weekLabel } from "./hooks/atividades";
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
    aba,
    setAba,
    atividades,
    registrar,
    layout,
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

  const capa =
    layout === "phone" ? (
      <CapaTreino aba={aba} onAba={setAba} summary={treinos.summary} atividades={atividades} />
    ) : (
      <FaixaTreino
        aba={aba}
        onAba={setAba}
        summary={treinos.summary}
        atividades={atividades}
        portrait={layout === "portrait"}
      />
    );

  const registrarCartao = registrar.supported ? <RegistrarAtividadeCartao onClick={registrar.open} /> : null;
  const semana = atividades.week;
  const listaAtividades = (
    <AtividadesSemana
      atividades={atividades}
      registrar={registrarCartao}
      selectedId={atividades.selected?.id}
      descanso={false}
    />
  );
  const detalheAtividade = !semana ? null : semana.items.length === 0 ? (
    <SemanaDescanso range={weekLabel(atividades.start, atividades.today).range} />
  ) : (
    <DetalhePainel
      detail={atividades.detail}
      today={atividades.today}
      onRemove={atividades.remove}
      onUnlink={atividades.unlink}
    />
  );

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
      <div className="flex flex-col gap-4 px-5.5 pt-6 pb-4">
        {capa}
        {aba === "atividades" ? (
          <ByLayout
            phone={<AtividadesSemana atividades={atividades} registrar={registrarCartao} />}
            portrait={
              <>
                {semana ? (
                  <div className="grid grid-cols-2 items-start gap-3">
                    <SuaSemana week={semana} today={atividades.today} praticou />
                    <CaloriasPorDia week={semana} today={atividades.today} />
                  </div>
                ) : null}
                <Columns className="grid-cols-2">
                  <Column>{listaAtividades}</Column>
                  <Column>{detalheAtividade}</Column>
                </Columns>
              </>
            }
            landscape={
              <Columns className="grid-cols-3">
                <Column>{listaAtividades}</Column>
                <Column>{detalheAtividade}</Column>
                <Column>
                  {semana ? (
                    <>
                      <SuaSemana week={semana} today={atividades.today} />
                      <CaloriasPorDia week={semana} today={atividades.today} comVariacao />
                      <MaisPraticou week={semana} />
                    </>
                  ) : null}
                </Column>
              </Columns>
            }
          />
        ) : (
          <ByLayout
            phone={
              <>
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
              <Columns className="grid-cols-2">
                <Column>
                  {lista}
                  {sessoes}
                </Column>
                <Column>{painel}</Column>
              </Columns>
            }
            landscape={
              <Columns className="grid-cols-3">
                <Column>{lista}</Column>
                <Column>{painel}</Column>
                <Column>{sessoes}</Column>
              </Columns>
            }
          />
        )}

        {layout === "phone" ? <DetalheAtividadeSheet atividades={atividades} /> : null}
        <EscolherSemanaSheet atividades={atividades} />
        <RegistrarAtividadeSheet registrar={registrar} />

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
      </div>
    </WideFrame>
  );
}
