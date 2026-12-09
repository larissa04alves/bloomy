"use client";

import type { ReactNode } from "react";

import {
  CheckSquareIcon,
  FireIcon,
  FootprintsIcon,
  GaugeIcon,
  HeartbeatIcon,
  HeartIcon,
  MapPinLineIcon,
  TimerIcon,
  TrashIcon,
} from "@phosphor-icons/react";

import { activityKind } from "@/lib/activity-types";
import type { ActivityDetail } from "@/lib/api-types";

import { detailSubtitle, exerciseSummary, hrPath, minutesBetween, pace } from "../hooks/atividades";
import type { DetalheAtividade } from "../hooks/useAtividades";
import { AtividadeIcone } from "./AtividadeIcone";

const KM = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const COUNT = new Intl.NumberFormat("pt-BR");

/** Título, subtítulo e ícone do detalhe: a gaveta (celular) e a coluna (tablet) usam. */
export function detalheCabecalho(d: DetalheAtividade, today: string) {
  if (d.kind === "session") {
    const s = d.data.session;
    return {
      title: d.data.name,
      subtitle: detailSubtitle(s.day, s.startedAt, s.completedAt ?? s.startedAt, today),
      icon: "barbell" as const,
    };
  }
  const a = d.data;
  const kind = activityKind(a.type);
  return { title: kind.label, subtitle: detailSubtitle(a.day, a.startedAt, a.endedAt, today), icon: kind.icon };
}

/** Conteúdo do detalhe (sem cabeçalho): números, curva de FC, exercícios e ações. */
export function AtividadeDetalhe({
  detail,
  onRemove,
  onUnlink,
}: {
  detail: DetalheAtividade;
  onRemove: (id: string) => void;
  onUnlink: (activityId: string) => void;
}) {
  if (detail.kind === "session") {
    const { session, exercises, activity } = detail.data;
    const minutes = minutesBetween(session.startedAt, session.completedAt ?? session.startedAt);
    const setsDone = exercises.reduce((acc, e) => acc + e.sets.filter((s) => s.done).length, 0);
    const rows = exercises
      .map((e) => ({ id: e.id, name: e.name, summary: exerciseSummary(e.sets) }))
      .filter((r) => r.summary);
    return (
      <div className="flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-2">
          <Kpi icon={<TimerIcon size={18} weight="fill" />} value={minutes} unit="min" label="Duração" />
          <Kpi icon={<CheckSquareIcon size={18} weight="fill" />} value={setsDone} label="Séries feitas" />
          {activity?.kcal != null ? (
            <Kpi icon={<FireIcon size={18} weight="fill" />} value={activity.kcal} unit="kcal" label="Calorias" />
          ) : null}
          {activity?.hrAvg != null ? (
            <Kpi icon={<HeartIcon size={18} weight="fill" />} value={activity.hrAvg} unit="bpm" label="FC média" />
          ) : null}
        </div>
        {rows.length > 0 ? (
          <div className="flex flex-col rounded-[18px] border border-hairline bg-white px-3 py-0.5">
            {rows.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm font-bold text-ink not-first:border-t not-first:border-hairline-soft"
              >
                <span className="truncate">{r.name}</span>
                <span className="shrink-0 text-xs font-bold text-ink-read">{r.summary}</span>
              </div>
            ))}
          </div>
        ) : null}
        {activity ? (
          <p className="text-center text-xs font-semibold text-ink-read">
            Calorias e frequência cardíaca {activity.source ? `do ${activity.source}` : "do Health Connect"} ·{" "}
            <button type="button" onClick={() => onUnlink(activity.id)} className="font-bold underline">
              desfazer
            </button>
          </p>
        ) : null}
      </div>
    );
  }

  const a = detail.data;
  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-2">{activityKpis(a)}</div>
      <CurvaFc samples={a.hrSamples} />
      <p className="text-center text-xs font-semibold text-ink-read">
        Registrada pelo {a.source ?? "Health Connect"}
      </p>
      <button
        type="button"
        onClick={() => onRemove(a.id)}
        className="flex items-center gap-1.5 self-center rounded-full px-3.5 py-2.5 text-sm font-bold text-ink-read"
      >
        <TrashIcon size={16} weight="bold" />
        Remover atividade
      </button>
    </div>
  );
}

function activityKpis(a: ActivityDetail): ReactNode[] {
  const durationMs = Date.parse(a.endedAt) - Date.parse(a.startedAt);
  const icon = activityKind(a.type).icon;
  const kpis: ReactNode[] = [
    <Kpi key="dur" icon={<TimerIcon size={18} weight="fill" />} value={minutesBetween(a.startedAt, a.endedAt)} unit="min" label="Duração" />,
  ];
  if (a.kcal != null) kpis.push(<Kpi key="kcal" icon={<FireIcon size={18} weight="fill" />} value={a.kcal} unit="kcal" label="Calorias" />);
  if (a.hrAvg != null) kpis.push(<Kpi key="hr" icon={<HeartIcon size={18} weight="fill" />} value={a.hrAvg} unit="bpm" label="FC média" />);
  if (a.hrMax != null) kpis.push(<Kpi key="hrmax" icon={<HeartbeatIcon size={18} weight="fill" />} value={a.hrMax} unit="bpm" label="FC máxima" />);
  if (a.steps != null) kpis.push(<Kpi key="steps" icon={<FootprintsIcon size={18} weight="fill" />} value={COUNT.format(a.steps)} label="Passos" />);
  if (a.distanceM != null && a.distanceM > 0) {
    kpis.push(<Kpi key="dist" icon={<MapPinLineIcon size={18} weight="fill" />} value={KM.format(a.distanceM / 1000)} unit="km" label="Distância" />);
    if (icon === "run" || icon === "walk") {
      kpis.push(<Kpi key="pace" icon={<GaugeIcon size={18} weight="fill" />} value={pace(durationMs, a.distanceM)} unit="/km" label="Ritmo médio" />);
    }
  }
  return kpis;
}

function Kpi({ icon, value, unit, label }: { icon: ReactNode; value: ReactNode; unit?: string; label: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-[18px] bg-lilac-tint-soft p-3">
      <span className="text-pink-bright">{icon}</span>
      <b className="font-display text-2xl leading-tight font-bold text-ink">
        {value}
        {unit ? <small className="ml-0.5 font-display text-sm font-bold text-ink-read">{unit}</small> : null}
      </b>
      <span className="text-xs font-bold text-ink-read">{label}</span>
    </div>
  );
}

function CurvaFc({ samples }: { samples: number[] }) {
  const d = hrPath(samples, 300, 70);
  if (!d) return null;
  return (
    <div className="rounded-[18px] bg-lilac-tint-soft p-3">
      <div className="flex items-center justify-between text-xs font-extrabold text-ink-read">
        <span>Frequência cardíaca</span>
        <b className="font-display text-sm font-bold text-ink">
          {Math.min(...samples)} – {Math.max(...samples)} bpm
        </b>
      </div>
      <svg viewBox="0 0 300 70" preserveAspectRatio="none" className="mt-1.5 block h-17.5 w-full" aria-hidden>
        <path d={d} fill="none" stroke="#e08ab0" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

/** Detalhe em coluna (tablet): mesmo conteúdo da gaveta, num cartão. */
export function DetalhePainel({
  detail,
  today,
  onRemove,
  onUnlink,
}: {
  detail: DetalheAtividade | null;
  today: string;
  onRemove: (id: string) => void;
  onUnlink: (activityId: string) => void;
}) {
  if (!detail) return <div className="h-80 animate-pulse rounded-card-lg bg-white shadow-card" />;
  const head = detalheCabecalho(detail, today);
  return (
    <section className="flex flex-col gap-3.5 rounded-card-lg bg-white p-4.5 shadow-card">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-pink-tint text-pink-deep">
          <AtividadeIcone icon={head.icon} size={22} />
        </span>
        <div className="flex min-w-0 flex-col">
          <h4 className="font-display text-lg font-bold text-ink">{head.title}</h4>
          <span className="text-xs font-semibold text-ink-read">{head.subtitle}</span>
        </div>
      </div>
      <AtividadeDetalhe detail={detail} onRemove={onRemove} onUnlink={onUnlink} />
    </section>
  );
}
