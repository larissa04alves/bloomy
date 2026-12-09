"use client";

import {
  ArrowBendDownRightIcon,
  CheckCircleIcon,
  CheckIcon,
  FireIcon,
  HeartIcon,
  SneakerMoveIcon,
  TimerIcon,
} from "@phosphor-icons/react";

import { cn } from "@bloomy/ui/lib/utils";

import { BottomSheet } from "@/components/bottom-sheet";
import { ToggleSwitch } from "@/components/toggle-switch";
import { activityKind } from "@/lib/activity-types";
import type { HealthActivityInput } from "@/lib/api-types";
import { dayFor } from "@/server/shared/day";

import { dayLabel, formatKcal, formatMinutes, minutesBetween, timeOf } from "../hooks/atividades";
import { canSelect } from "../hooks/registrar";
import type { RegistrarAtividade } from "../hooks/useRegistrarAtividade";

const PLAY_STORE = "https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata";

/** Gaveta "Registrar atividade": o que o Health Connect trouxe dos últimos 7 dias, por dia. */
export function RegistrarAtividadeSheet({ registrar: r }: { registrar: RegistrarAtividade }) {
  const n = r.selected.size;
  return (
    <BottomSheet
      open={r.isOpen}
      onOpenChange={(open) => {
        if (!open) r.close();
      }}
      title="Registrar atividade"
      subtitle="Últimos 7 dias no Health Connect"
      tone="lilac"
      icon={<SneakerMoveIcon size={18} weight="fill" />}
      footer={
        r.state === "ready" ? (
          <button
            type="button"
            disabled={n === 0 || r.saving}
            onClick={r.save}
            className="flex h-13 w-full items-center justify-center rounded-full bg-lilac font-display text-base font-bold text-white shadow-btn disabled:opacity-50 disabled:shadow-none"
          >
            {r.saving ? "Registrando…" : n === 1 ? "Registrar 1 atividade" : `Registrar ${n} atividades`}
          </button>
        ) : undefined
      }
    >
      <Conteudo r={r} />
    </BottomSheet>
  );
}

function Conteudo({ r }: { r: RegistrarAtividade }) {
  if (r.state === "loading" || r.state === "idle") {
    return <div className="mb-4 h-40 animate-pulse rounded-card bg-lilac-tint-soft" />;
  }
  if (r.state === "not-installed") {
    return (
      <Aviso texto="O Health Connect não está instalado">
        <a href={PLAY_STORE} target="_blank" rel="noreferrer" className={BOTAO}>
          Abrir Play Store
        </a>
      </Aviso>
    );
  }
  if (r.state === "denied") {
    return (
      <Aviso texto="O Bloomy precisa ler seus exercícios no Health Connect">
        <button type="button" onClick={r.openSettings} className={BOTAO}>
          Abrir configurações
        </button>
      </Aviso>
    );
  }
  if (r.state === "empty") return <Aviso texto="Nenhuma atividade nos últimos 7 dias" />;

  const today = dayFor();
  const groups: { day: string; items: HealthActivityInput[] }[] = [];
  for (const c of r.candidates) {
    const day = dayFor(new Date(c.endedAt));
    const last = groups.at(-1);
    if (last?.day === day) last.items.push(c);
    else groups.push({ day, items: [c] });
  }
  const byId = new Map(r.states.map((s) => [s.hcId, s]));

  return (
    <div className="flex flex-col gap-2.5 pb-2">
      {groups.map((g) => (
        <div key={g.day} className="flex flex-col gap-2.5">
          <p className="mt-1 text-xs font-extrabold tracking-[0.06em] text-ink-read uppercase">{dayLabel(g.day, today)}</p>
          {g.items.map((c) => {
            const s = byId.get(c.hcId)!;
            const on = r.selected.has(c.hcId);
            const blocked = !on && !canSelect(s, r.selected);
            return (
              <div
                key={c.hcId}
                className={cn(
                  "flex flex-col rounded-card border border-hairline bg-white p-3",
                  on && "border-transparent bg-lilac-tint",
                  blocked && "opacity-55",
                )}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  disabled={blocked}
                  onClick={() => r.toggle(c.hcId)}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-full border-2 border-control-off text-white",
                      on && "border-lilac bg-lilac",
                    )}
                  >
                    {on ? <CheckIcon size={13} weight="bold" /> : null}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-extrabold text-ink">{activityKind(c.type).label}</span>
                    <span className="mt-0.75 flex flex-wrap gap-x-2.5 gap-y-1 text-xs font-bold text-ink-read">
                      <span>
                        {timeOf(c.startedAt)} – {timeOf(c.endedAt)}
                      </span>
                      <Meta icon={<TimerIcon size={12} weight="fill" />}>{formatMinutes(minutesBetween(c.startedAt, c.endedAt))}</Meta>
                      {c.kcal != null ? <Meta icon={<FireIcon size={12} weight="fill" />}>{formatKcal(c.kcal)}</Meta> : null}
                      {c.hrAvg != null ? <Meta icon={<HeartIcon size={12} weight="fill" />}>{c.hrAvg} bpm</Meta> : null}
                    </span>
                    {s.registered ? (
                      <Selo className="bg-green-tint text-[#3d7d5c]">
                        <CheckCircleIcon size={12} weight="fill" />
                        Já registrada
                      </Selo>
                    ) : null}
                    {!s.registered && s.conflictsWith.length > 0 ? (
                      <Selo className="bg-lilac-tint-soft text-lilac-deep">
                        Mesmo horário de {s.conflictsWith[0].label}
                      </Selo>
                    ) : null}
                  </span>
                </button>
                {on && s.linkSessionId ? (
                  <div className="mt-2.5 ml-8.5 flex items-center gap-2 rounded-[14px] bg-white p-2.5 text-xs leading-snug font-semibold text-ink">
                    <ArrowBendDownRightIcon size={16} weight="bold" className="shrink-0 text-lilac-deep" />
                    <span className="flex-1">
                      Registrar junto ao treino do Bloomy <b className="text-pink-deep">{s.linkSessionName}</b>
                    </span>
                    <ToggleSwitch
                      checked={!r.unlinked.has(c.hcId)}
                      onCheckedChange={() => r.toggleLink(c.hcId)}
                      label="Registrar junto ao treino do Bloomy"
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Meta({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      <span className="text-lilac-deep">{icon}</span>
      {children}
    </span>
  );
}

function Selo({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={cn("mt-1.5 inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.75 text-xs font-extrabold", className)}>
      {children}
    </span>
  );
}

const BOTAO =
  "flex h-11 items-center justify-center rounded-full bg-lilac-tint px-5 font-display text-sm font-bold text-lilac-deep";

function Aviso({ texto, children }: { texto: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-col items-center gap-3 rounded-card border border-dashed border-hairline px-4 py-7 text-center">
      <b className="font-display text-base font-bold text-ink">{texto}</b>
      {children}
    </div>
  );
}
