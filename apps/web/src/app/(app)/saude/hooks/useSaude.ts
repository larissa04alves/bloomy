"use client";

import { useState } from "react";

import type { Appointment, Exam, Medication, WeightLog } from "@/lib/api-types";
import { dayFor } from "@/server/shared/day";

import { useAgendaRemedios } from "./useAgendaRemedios";
import { useConsultas } from "./useConsultas";
import { useExames } from "./useExames";
import { useHistorySheet } from "./useHistorySheet";
import { usePeso } from "./usePeso";

export type RetornoTarget = { kind: "consulta" | "exame"; id: string };

/** A Saúde inteira: os dados das seções e o estado dos modais e sheets. */
export function useSaude() {
  const consultas = useConsultas();
  const exames = useExames();
  const agenda = useAgendaRemedios();
  const peso = usePeso();
  const history = useHistorySheet(exames.historico, consultas.historico);

  // Modais de consulta / exame / remédio (undefined = criar; objeto = editar).
  const [apptModal, setApptModal] = useState<{
    open: boolean;
    initial?: Appointment;
    initialStatus?: "scheduled" | "to_schedule";
  }>({ open: false });
  const [examModal, setExamModal] = useState<{ open: boolean; initial?: Exam }>({ open: false });
  const [medModal, setMedModal] = useState<{ open: boolean; initial?: Medication }>({ open: false });
  // Modal de peso (undefined = registrar; objeto = editar) e sheet de histórico.
  const [pesoModal, setPesoModal] = useState<{ open: boolean; initial?: WeightLog }>({
    open: false,
  });
  const [pesoHistory, setPesoHistory] = useState(false);
  // Sheet de retorno (após concluir).
  const [retorno, setRetorno] = useState<{ open: boolean; target?: RetornoTarget }>({ open: false });
  // Sheet do resultado do exame (anexar o laudo ou concluir sem ele).
  const [resultado, setResultado] = useState<{ open: boolean; exam?: Exam }>({ open: false });

  return {
    consultas,
    exames,
    agenda,
    peso,
    history,
    today: dayFor(),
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
  };
}
