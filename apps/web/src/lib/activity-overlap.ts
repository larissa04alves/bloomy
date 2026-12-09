/** Regras puras de sobreposição entre atividades do Health Connect e o que já existe.
 *  A gaveta "Registrar atividade" usa para marcar as linhas; o servidor reaplica no
 *  POST para não confiar no link enviado. */

import { activityKind } from "@/lib/activity-types";
import type { ActivityMatchContext } from "@/lib/api-types";

export type Interval = { start: number; end: number }; // ms

type Candidate = { hcId: string; type: string; startedAt: string; endedAt: string };

export type CandidateState = {
  hcId: string;
  registered: boolean;
  linkSessionId: string | null;
  linkSessionName: string | null;
  /** No mesmo horário: outra candidata (id = hcId) ou algo já gravado (`registered`):
   *  importada, ligada ou não, ou sessão que já tem atividade (id = `session:<id>`). */
  conflictsWith: { id: string; label: string; registered: boolean }[];
};

/** Cruzamento mínimo: metade da duração da atividade (link) ou da menor (conflito). */
const MIN_SHARE = 0.5;

export function overlapMs(a: Interval, b: Interval): number {
  return Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
}

const toInterval = (x: { startedAt: string; endedAt: string }): Interval => ({
  start: Date.parse(x.startedAt),
  end: Date.parse(x.endedAt),
});

const duration = (i: Interval) => i.end - i.start;

/** Mesmo horário: o cruzamento cobre ao menos metade da menor das duas. */
function sameTime(a: Interval, b: Interval): boolean {
  return overlapMs(a, b) >= MIN_SHARE * Math.min(duration(a), duration(b));
}

export function annotateCandidates(candidates: Candidate[], ctx: ActivityMatchContext): CandidateState[] {
  const registered = new Set(ctx.imported.map((i) => i.hcId));
  const intervals = new Map(candidates.map((c) => [c.hcId, toInterval(c)]));

  // Cada sessão livre fica com a candidata de maior cruzamento, e cada candidata com
  // uma sessão só: pares ordenados pelo cruzamento, atribuídos de forma gulosa.
  const pairs = candidates
    .filter((c) => !registered.has(c.hcId))
    .flatMap((c) => {
      const ci = intervals.get(c.hcId)!;
      return ctx.sessions
        .filter((s) => !s.linked)
        .map((s) => ({ hcId: c.hcId, session: s, overlap: overlapMs(ci, toInterval(s)) }))
        .filter((p) => p.overlap > 0 && p.overlap >= MIN_SHARE * duration(ci));
    })
    .sort((a, b) => b.overlap - a.overlap);
  const links = new Map<string, { id: string; name: string }>();
  const takenSessions = new Set<string>();
  for (const p of pairs) {
    if (links.has(p.hcId) || takenSessions.has(p.session.id)) continue;
    links.set(p.hcId, { id: p.session.id, name: p.session.name });
    takenSessions.add(p.session.id);
  }

  const linkedSessions = ctx.sessions.filter((s) => s.linked);

  return candidates.map((c) => {
    const ci = intervals.get(c.hcId)!;
    const isRegistered = registered.has(c.hcId);
    const conflictsWith = isRegistered
      ? []
      : [
          ...candidates
            .filter((o) => o.hcId !== c.hcId && !registered.has(o.hcId) && sameTime(ci, intervals.get(o.hcId)!))
            .map((o) => ({ id: o.hcId, label: activityKind(o.type).label, registered: false })),
          ...ctx.imported
            .filter((o) => o.hcId !== c.hcId && sameTime(ci, toInterval(o)))
            .map((o) => ({ id: o.hcId, label: activityKind(o.type).label, registered: true })),
          ...linkedSessions
            .filter((o) => sameTime(ci, toInterval(o)))
            .map((o) => ({ id: `session:${o.id}`, label: o.name, registered: true })),
        ];
    const link = links.get(c.hcId) ?? null;
    return {
      hcId: c.hcId,
      registered: isRegistered,
      linkSessionId: link?.id ?? null,
      linkSessionName: link?.name ?? null,
      conflictsWith,
    };
  });
}
