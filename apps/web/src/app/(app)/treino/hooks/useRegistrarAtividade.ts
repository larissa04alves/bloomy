"use client";

import { useCallback, useEffect, useState } from "react";

import { toast } from "sonner";

import { annotateCandidates, type CandidateState } from "@/lib/activity-overlap";
import { api } from "@/lib/api";
import type { ActivityMatchContext, HealthActivityInput } from "@/lib/api-types";
import { ensureHealthAccess, healthAvailable, openHealthSettings, readRecentActivities } from "@/lib/native-health";
import { toastError } from "@/lib/toast";

import { buildRegistrations, toggleSelected } from "./registrar";

export type RegistrarEstado = "idle" | "loading" | "not-installed" | "denied" | "empty" | "ready";

/** Fluxo "Registrar atividade": só existe no app com o plugin de saúde (`supported`).
 *  Lê os últimos 7 dias do Health Connect, cruza com o que já existe no servidor e
 *  envia as marcadas. */
export function useRegistrarAtividade(onSaved: () => void) {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    void healthAvailable().then((a) => setSupported(a !== "unsupported"));
  }, []);

  const [state, setState] = useState<RegistrarEstado>("idle");
  const [candidates, setCandidates] = useState<HealthActivityInput[]>([]);
  const [states, setStates] = useState<CandidateState[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [unlinked, setUnlinked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const close = useCallback(() => setState("idle"), []);

  const open = useCallback(async () => {
    setState("loading");
    setSelected(new Set());
    setUnlinked(new Set());
    try {
      const available = await healthAvailable();
      if (available === "unsupported") return setState("idle");
      if (available === "not-installed") return setState("not-installed");
      if ((await ensureHealthAccess()) === "denied") return setState("denied");
      const [read, ctx] = await Promise.all([
        readRecentActivities(),
        api.get<ActivityMatchContext>("/api/activities/recent"),
      ]);
      setCandidates(read);
      setStates(annotateCandidates(read, ctx));
      setState(read.length ? "ready" : "empty");
    } catch (e) {
      toastError(e, "Não foi possível ler o Health Connect");
      setState("idle");
    }
  }, []);

  const save = useCallback(async () => {
    const activities = buildRegistrations(candidates, states, selected, unlinked);
    if (activities.length === 0) return;
    setSaving(true);
    try {
      await api.post("/api/activities", { activities });
      setState("idle");
      toast(activities.length === 1 ? "Atividade registrada" : `${activities.length} atividades registradas`);
      onSaved();
    } catch (e) {
      toastError(e, "Não foi possível registrar");
    } finally {
      setSaving(false);
    }
  }, [candidates, states, selected, unlinked, onSaved]);

  return {
    supported,
    isOpen: state !== "idle",
    open,
    close,
    state,
    candidates,
    states,
    selected,
    unlinked,
    toggle: (hcId: string) => setSelected((s) => toggleSelected(s, hcId, states)),
    toggleLink: (hcId: string) =>
      setUnlinked((u) => {
        const next = new Set(u);
        if (next.has(hcId)) next.delete(hcId);
        else next.add(hcId);
        return next;
      }),
    openSettings: () => void openHealthSettings(),
    save,
    saving,
  };
}

export type RegistrarAtividade = ReturnType<typeof useRegistrarAtividade>;
