"use client";

import { CheckCircleIcon } from "@phosphor-icons/react";

import { IconChip } from "@/components/icon-chip";
import type { RecentSession } from "@/lib/api-types";

import { recentSessionLabel } from "../hooks/format";

export function UltimasSessoes({ sessions }: { sessions: RecentSession[] }) {
  if (sessions.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold text-ink">Últimas sessões</h2>
      <div className="flex flex-col gap-2">
        {sessions.map((s) => {
          const { title, detail, date } = recentSessionLabel(s);
          return (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-card bg-white p-3 shadow-card-sm"
            >
              <IconChip tone="pink" icon={<CheckCircleIcon size={22} weight="fill" />} />
              <div className="flex flex-1 flex-col">
                <span className="text-sm font-bold text-ink">{title}</span>
                <span className="text-xs font-semibold text-ink-read">{detail}</span>
              </div>
              <span className="text-xs font-bold text-pink-deep">{date}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
