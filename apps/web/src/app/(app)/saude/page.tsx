"use client";

import { HeartPulseIcon } from "@/components/icons/heart-pulse";
import { LoadingOverlay } from "@/components/loading-overlay";
import { Screen } from "@/components/screen";
import { ByLayout, Column, Columns, WideFrame } from "@/components/tablet-layout";

import { AgendaRemediosSection } from "./components/AgendaRemediosSection";
import { AppointmentModal } from "./components/AppointmentModal";
import { ConsultasSection } from "./components/ConsultasSection";
import { EstoqueRemedios } from "./components/EstoqueRemedios";
import { ExamModal } from "./components/ExamModal";
import { ExamesSection } from "./components/ExamesSection";
import { HistorySheet } from "./components/HistorySheet";
import { MedicationModal } from "./components/MedicationModal";
import { PesoHistorySheet } from "./components/PesoHistorySheet";
import { PesoModal } from "./components/PesoModal";
import { PesoSection } from "./components/PesoSection";
import { ProximaConsultaCard } from "./components/ProximaConsultaCard";
import { ResultadoSheet } from "./components/ResultadoSheet";
import { RetornoSheet } from "./components/RetornoSheet";
import { useSaude } from "./hooks/useSaude";

export default function SaudePage() {
  const {
    consultas,
    exames,
    agenda,
    peso,
    history,
    today,
    apptModal,
    setApptModal,
    examModal,
    setExamModal,
    medModal,
    setMedModal,
    pesoModal,
    setPesoModal,
    pesoHistory,
    setPesoHistory,
    retorno,
    setRetorno,
    resultado,
    setResultado,
  } = useSaude();

  const proxima = <ProximaConsultaCard proxima={consultas.proxima} />;
  const consultasSection = (
    <ConsultasSection
      ativas={consultas.ativas}
      onAdd={() => setApptModal({ open: true })}
      onEdit={(a) => setApptModal({ open: true, initial: a })}
      onDelete={consultas.remove}
      onComplete={(a) => setRetorno({ open: true, target: { kind: "consulta", id: a.id } })}
      onSchedule={(a) => setApptModal({ open: true, initial: a, initialStatus: "scheduled" })}
      onHistory={() => history.openHistory("consulta")}
    />
  );
  const examesSection = (
    <ExamesSection
      ativos={exames.ativos}
      onAdd={() => setExamModal({ open: true })}
      onEdit={(e) => setExamModal({ open: true, initial: e })}
      onDelete={exames.remove}
      // o retorno é decidido ao marcar como feito; o laudo, no modal de resultado.
      onMarkDone={(e) => setRetorno({ open: true, target: { kind: "exame", id: e.id } })}
      onComplete={(e) => setResultado({ open: true, exam: e })}
      onHistory={() => history.openHistory("exame")}
    />
  );
  const agendaSection = (
    <AgendaRemediosSection
      medications={agenda.medications}
      onAdd={() => setMedModal({ open: true })}
      onEdit={(m) => setMedModal({ open: true, initial: m })}
      onDelete={agenda.remove}
    />
  );
  const estoque = (
    <EstoqueRemedios
      medications={agenda.medications}
      today={today}
      onRegister={(m) => setMedModal({ open: true, initial: m })}
    />
  );
  const pesoSection = (
    <PesoSection
      weights={peso.weights}
      period={peso.period}
      onPeriodChange={peso.setPeriod}
      onAdd={() => setPesoModal({ open: true })}
      onHistory={() => setPesoHistory(true)}
    />
  );

  return (
    <WideFrame>
      <Screen title="Saúde" subtitle="Consultas, exames e agenda de remédios">
        <ByLayout
          phone={
            <>
              {proxima}
              {consultasSection}
              {examesSection}
              {agendaSection}
              {pesoSection}
            </>
          }
          portrait={
            <>
              {proxima}
              <Columns className="grid-cols-2">
                <Column>
                  {consultasSection}
                  {examesSection}
                </Column>
                <Column>
                  {agendaSection}
                  {estoque}
                  {pesoSection}
                </Column>
              </Columns>
            </>
          }
          landscape={
            <Columns className="grid-cols-3">
              <Column>
                {proxima}
                {consultasSection}
              </Column>
              <Column>
                {examesSection}
                {pesoSection}
              </Column>
              <Column>
                {agendaSection}
                {estoque}
              </Column>
            </Columns>
          }
        />

        <AppointmentModal
          open={apptModal.open}
          onOpenChange={(open) => setApptModal((s) => ({ ...s, open }))}
          initial={apptModal.initial}
          initialStatus={apptModal.initialStatus}
          onSubmit={(input) =>
            apptModal.initial
              ? consultas.update(apptModal.initial.id, input)
              : consultas.create(input)
          }
        />

        <ExamModal
          open={examModal.open}
          onOpenChange={(open) => setExamModal((s) => ({ ...s, open }))}
          initial={examModal.initial}
          onSubmit={(input, attachment) =>
            examModal.initial
              ? exames.update(examModal.initial.id, input, attachment)
              : exames.create(input, attachment)
          }
        />

        <MedicationModal
          open={medModal.open}
          onOpenChange={(open) => setMedModal((s) => ({ ...s, open }))}
          initial={medModal.initial}
          onSubmit={(input) =>
            medModal.initial ? agenda.update(medModal.initial.id, input) : agenda.create(input)
          }
        />

        <RetornoSheet
          open={retorno.open}
          onOpenChange={(open) => setRetorno((s) => ({ ...s, open }))}
          title="Agendar retorno?"
          onConfirm={(opts) => {
            const t = retorno.target;
            if (!t) return;
            // consulta: concluir já; exame: marcar feito (o laudo vem depois).
            if (t.kind === "consulta") consultas.complete(t.id, opts);
            else exames.markDone(t.id, opts);
          }}
        />

        <ResultadoSheet
          open={resultado.open}
          onOpenChange={(open) => setResultado((s) => ({ ...s, open }))}
          examName={resultado.exam?.name ?? ""}
          onConfirm={(file) => {
            const target = resultado.exam;
            if (!target) return;
            // anexar já conclui; sem arquivo, conclui sem laudo.
            if (file) exames.attach(target.id, file);
            else exames.complete(target.id);
          }}
        />

        <HistorySheet
          open={history.open}
          onOpenChange={history.onOpenChange}
          title={history.title}
          items={history.items}
        />

        <PesoModal
          open={pesoModal.open}
          onOpenChange={(open) => setPesoModal((s) => ({ ...s, open }))}
          initial={pesoModal.initial}
          lastGrams={peso.lastGrams}
          saving={peso.saving}
          onSubmit={(input) =>
            pesoModal.initial ? peso.update(pesoModal.initial.id, input) : peso.create(input)
          }
        />

        <PesoHistorySheet
          open={pesoHistory}
          onOpenChange={setPesoHistory}
          weights={peso.weights}
          onEdit={(w) => {
            setPesoHistory(false);
            setPesoModal({ open: true, initial: w });
          }}
          onDelete={peso.remove}
        />

        {consultas.creating || exames.creating || agenda.creating ? (
          <LoadingOverlay
            label={
              consultas.creating
                ? "Salvando consulta…"
                : exames.creating
                  ? "Adicionando exame…"
                  : "Cadastrando remédio…"
            }
          >
            <HeartPulseIcon animate size={40} className="text-lilac-deep" />
          </LoadingOverlay>
        ) : null}
      </Screen>
    </WideFrame>
  );
}
