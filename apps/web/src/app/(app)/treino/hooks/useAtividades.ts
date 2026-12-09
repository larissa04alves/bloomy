"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "@/lib/api";
import type {
  ActivityDetail,
  ActivityItem,
  ActivityWeek,
  ActivityWeekSummary,
  SessionWithActivity,
} from "@/lib/api-types";
import { toastError } from "@/lib/toast";
import { useResource } from "@/lib/use-resource";
import { addDays, dayFor, weekDays } from "@/server/shared/day";

import { kcalOn } from "./atividades";

export type DetalheAtividade =
  | { kind: "imported"; data: ActivityDetail }
  | { kind: "session"; data: SessionWithActivity };

/** Aba Atividades: semana navegável (seg–dom), gaveta de semanas e detalhe de uma linha.
 *  `onChanged` roda depois de remover ou desfazer, para o resumo do Treino acompanhar. */
export function useAtividades(enabled: boolean, onChanged: () => void) {
  const today = dayFor();
  const currentStart = weekDays(today)[0];
  const [start, setStart] = useState(currentStart);

  const { data: week, loading, reload } = useResource<ActivityWeek>(
    useCallback(() => api.get<ActivityWeek>(`/api/activities?week=${start}`), [start]),
    enabled,
  );
  // useResource só busca sozinho ao montar; a troca de semana pede a busca nova.
  const firstStart = useRef(start);
  useEffect(() => {
    if (start === firstStart.current) return;
    firstStart.current = start;
    if (enabled) reload();
  }, [start, enabled, reload]);

  // As kcal de hoje (cartão da aba) ficam guardadas enquanto ela navega por outras semanas.
  const [todayKcal, setTodayKcal] = useState<number | null>(null);
  const loadedToday = week?.start === currentStart ? kcalOn(week, today) : null;
  if (loadedToday !== null && loadedToday !== todayKcal) setTodayKcal(loadedToday);

  const canNext = start < currentStart;
  const canPrev = week?.firstWeek != null && start > week.firstWeek;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [weeks, setWeeks] = useState<ActivityWeekSummary[]>([]);
  const openPicker = useCallback(async () => {
    setPickerOpen(true);
    try {
      setWeeks((await api.get<{ weeks: ActivityWeekSummary[] }>("/api/activities/weeks")).weeks);
    } catch (e) {
      toastError(e, "Não foi possível carregar as semanas");
    }
  }, []);

  const closePicker = useCallback(() => setPickerOpen(false), []);

  const [selected, setSelected] = useState<ActivityItem | null>(null);
  const [detail, setDetail] = useState<DetalheAtividade | null>(null);
  const openDetail = useCallback(async (item: ActivityItem) => {
    setSelected(item);
    setDetail(null);
    try {
      setDetail(
        item.kind === "session"
          ? { kind: "session", data: await api.get<SessionWithActivity>(`/api/sessions/${item.id}`) }
          : { kind: "imported", data: await api.get<ActivityDetail>(`/api/activities/${item.id}`) },
      );
    } catch (e) {
      toastError(e, "Não foi possível abrir a atividade");
    }
  }, []);
  const closeDetail = useCallback(() => {
    setSelected(null);
    setDetail(null);
  }, []);

  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;
  const changed = useCallback(() => {
    reload();
    onChangedRef.current();
  }, [reload]);

  const remove = useCallback(
    async (id: string) => {
      try {
        await api.del(`/api/activities/${id}`);
        closeDetail();
        changed();
      } catch (e) {
        toastError(e, "Não foi possível remover a atividade");
      }
    },
    [closeDetail, changed],
  );

  const unlink = useCallback(
    async (activityId: string) => {
      try {
        await api.del(`/api/activities/${activityId}/link`);
        closeDetail();
        changed();
      } catch (e) {
        toastError(e, "Não foi possível desfazer");
      }
    },
    [closeDetail, changed],
  );

  return {
    today,
    todayKcal,
    week: week?.start === start ? week : null,
    loading,
    start,
    isCurrent: start === currentStart,
    canPrev,
    canNext,
    prev: () => canPrev && setStart(addDays(start, -7)),
    next: () => canNext && setStart(addDays(start, 7)),
    goTo: (s: string) => {
      setStart(s);
      setPickerOpen(false);
    },
    backToCurrent: () => setStart(currentStart),
    reload,
    pickerOpen,
    openPicker,
    closePicker,
    weeks,
    selected,
    detail,
    openDetail,
    closeDetail,
    remove,
    unlink,
  };
}

export type Atividades = ReturnType<typeof useAtividades>;
