"use client";

import {
  ArrowLeftIcon,
  BarbellIcon,
  CalendarDotsIcon,
  CalendarHeartIcon,
  DropHalfBottomIcon,
  DropIcon,
  PillIcon,
  SmileyIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ByLayout, WideFrame } from "@/components/tablet-layout";

import type { ReminderType } from "@/lib/api-types";
import type { Tone } from "@/lib/tone";

import { AtivarAviso } from "./components/AtivarAviso";
import { HorarioSheet } from "./components/HorarioSheet";
import { LembreteCard } from "./components/LembreteCard";
import { NotificacoesError } from "./components/NotificacoesError";
import { NotificacoesSkeleton } from "./components/NotificacoesSkeleton";
import { PermissaoAviso } from "./components/PermissaoAviso";
import { reminderSubtitle } from "./hooks/format";
import { useNotificacoes } from "./hooks/useNotificacoes";

/** Cor e ícone de cada domínio, iguais aos da Hoje (`RituaisGrid`, `ConsultaCard`):
 *  uma cor por domínio, em todas as telas, sem exceção. Fica no `page.tsx` porque é
 *  JSX — mesmo lugar onde a Metas guarda os dela. */
const META: Record<
  ReminderType,
  { tone: Tone; icon: ReactNode; title: string }
> = {
  water: {
    tone: "lilac",
    icon: <DropIcon size={22} weight="fill" />,
    title: "Água",
  },
  meds: {
    tone: "coral",
    icon: <PillIcon size={22} weight="fill" />,
    title: "Remédios",
  },
  workout: {
    tone: "pink",
    icon: <BarbellIcon size={22} weight="fill" />,
    title: "Treino",
  },
  mind: {
    tone: "lilac",
    icon: <SmileyIcon size={22} weight="fill" />,
    title: "Mente",
  },
  appointments: {
    tone: "lilac",
    icon: <CalendarHeartIcon size={22} weight="fill" />,
    title: "Consultas e exames",
  },
  pill: {
    tone: "peach",
    icon: <PillIcon size={22} weight="fill" />,
    title: "Pílula",
  },
  cycle_soon: {
    tone: "peach",
    icon: <CalendarDotsIcon size={22} weight="fill" />,
    title: "Ciclo chegando",
  },
  period_check: {
    tone: "peach",
    icon: <DropHalfBottomIcon size={22} weight="fill" />,
    title: "Ainda menstruada?",
  },
};

export default function NotificacoesPage() {
  const n = useNotificacoes();

  if (!n.ready) {
    return (
      <WideFrame>
        {n.error ? (
          <NotificacoesError onRetry={n.reload} />
        ) : (
          <NotificacoesSkeleton />
        )}
      </WideFrame>
    );
  }

  const { sheet } = n;

  const cards = (
    <>
      {n.reminders.map((reminder) => {
        const meta = META[reminder.type];
        const blocked = reminder.type === "meds" && !n.hasMedication;
        return (
          <LembreteCard
            key={reminder.id}
            tone={meta.tone}
            icon={meta.icon}
            title={meta.title}
            subtitle={reminderSubtitle(reminder.type, {
              time: reminder.time,
              hasMedication: n.hasMedication,
              pill: n.pill,
            })}
            enabled={reminder.enabled}
            // Sem remédio cadastrado o lembrete não tem horário para derivar: ligar
            // seria prometer uma notificação que nunca sai. O toggle mostra o valor
            // guardado e o `disabled` do botão barra o toque — sem guarda no handler.
            blocked={blocked}
            onToggle={(next) => n.setEnabled(reminder.id, next)}
            onEditTime={
              n.hasOwnTime(reminder.type)
                ? () => n.openSheet(reminder.id)
                : undefined
            }
          />
        );
      })}
      <LembreteCard
        tone="pink"
        icon={<BarbellIcon size={22} weight="fill" />}
        title="Aviso de fim do descanso"
        subtitle="Som e notificação quando o descanso acabar"
        enabled={n.restAlert}
        onToggle={(next) => void n.setRestAlert(next)}
      />
    </>
  );

  return (
    <WideFrame>
      <div className="flex flex-col gap-4 px-5.5 pt-6 pb-4">
        <header className="flex items-center justify-between">
          <Link
            href="/home"
            aria-label="Voltar"
            className="grid size-9.5 place-items-center rounded-control bg-lilac-tint-soft text-lilac-deep"
          >
            <ArrowLeftIcon size={18} weight="bold" />
          </Link>
          <h1 className="font-display text-lg font-bold text-ink">
            Notificações
          </h1>
          <span className="size-9.5" aria-hidden="true" />
        </header>

        {n.askActivation ? <AtivarAviso onActivate={n.activate} /> : null}
        {n.permission ? <PermissaoAviso status={n.permission} /> : null}

        <ByLayout
          phone={<div className="flex flex-col gap-3">{cards}</div>}
          portrait={<div className="grid grid-cols-2 gap-3">{cards}</div>}
          landscape={<div className="grid grid-cols-3 gap-3">{cards}</div>}
        />

        <p className="rounded-card bg-lilac-tint px-4 py-3 text-center text-sm font-semibold text-lilac-deep">
          Lembretes chegam como notificação, mesmo com o app fechado.
        </p>

        {sheet ? (
          <HorarioSheet
            open
            onOpenChange={(open) => n.setSheetOpen(sheet.reminder.id, open)}
            title={META[sheet.reminder.type].title}
            tone={META[sheet.reminder.type].tone}
            icon={META[sheet.reminder.type].icon}
            time={sheet.time}
            onSave={(time) => n.setTime(sheet.reminder.id, time)}
          />
        ) : null}
      </div>
    </WideFrame>
  );
}
