import "server-only";

import type { Db } from "@bloomy/db";
import { activity, type Activity } from "@bloomy/db/schema/activity";
import { setLog, workout, workoutSession } from "@bloomy/db/schema/workout";
import { and, count, desc, eq, gte, inArray, isNotNull, isNull, lte, min } from "drizzle-orm";

import { annotateCandidates } from "@/lib/activity-overlap";
import { activityKind } from "@/lib/activity-types";
import type {
  ActivityDetail,
  ActivityItem,
  ActivityMatchContext,
  ActivityRegistration,
  ActivityWeek,
} from "@/lib/api-types";
import { addDays, DAY_SCHEMA, dayFor, previousDay, weekDays } from "@/server/shared/day";
import { completedSessionOn, getSessionDetail, type SessionDetail } from "@/server/workout/session";

/** Janela da gaveta: os 7 dias do Health Connect mais um de folga. */
const MATCH_WINDOW_DAYS = 8;
const WEEKS_LISTED = 8;

const mondayOf = (day: string) => weekDays(day)[0];

// ── Registro ─────────────────────────────────────────────────────────────

async function matchContext(db: Db, userId: string, from: Date, to: Date): Promise<ActivityMatchContext> {
  const [sessions, imported] = await Promise.all([
    db
      .select({
        id: workoutSession.id,
        name: workout.name,
        startedAt: workoutSession.startedAt,
        completedAt: workoutSession.completedAt,
        linkedId: activity.id,
      })
      .from(workoutSession)
      .innerJoin(workout, eq(workout.id, workoutSession.workoutId))
      .leftJoin(activity, eq(activity.workoutSessionId, workoutSession.id))
      .where(
        and(
          eq(workoutSession.userId, userId),
          gte(workoutSession.completedAt, from),
          lte(workoutSession.startedAt, to),
        ),
      ),
    db
      .select()
      .from(activity)
      .where(and(eq(activity.userId, userId), gte(activity.endedAt, from), lte(activity.startedAt, to))),
  ]);
  return {
    sessions: sessions.map((s) => ({
      id: s.id,
      name: s.name,
      startedAt: s.startedAt.toISOString(),
      endedAt: s.completedAt!.toISOString(),
      linked: s.linkedId != null,
    })),
    imported: imported.map((a) => ({
      hcId: a.hcId,
      type: a.type,
      startedAt: a.startedAt.toISOString(),
      endedAt: a.endedAt.toISOString(),
      linked: a.workoutSessionId != null,
    })),
  };
}

export function activityMatchContext(db: Db, userId: string, now = new Date()): Promise<ActivityMatchContext> {
  return matchContext(db, userId, new Date(now.getTime() - MATCH_WINDOW_DAYS * 864e5), now);
}

/** Grava as atividades marcadas. O link pedido só vale se as regras de sobreposição
 *  concordarem (sessão concluída da pessoa, sem outra atividade, cruzamento ≥ 50%);
 *  senão a atividade entra solta. Registro repetido (mesmo `hcId`) é ignorado. */
export async function registerActivities(
  db: Db,
  userId: string,
  items: ActivityRegistration[],
): Promise<{ created: number }> {
  if (items.length === 0) return { created: 0 };
  const from = new Date(Math.min(...items.map((i) => Date.parse(i.startedAt))));
  const to = new Date(Math.max(...items.map((i) => Date.parse(i.endedAt))));
  const states = annotateCandidates(items, await matchContext(db, userId, from, to));
  const allowed = new Map(states.map((s) => [s.hcId, s.linkSessionId]));

  const rows = items.map((i) => {
    const endedAt = new Date(i.endedAt);
    const link = i.linkSessionId && allowed.get(i.hcId) === i.linkSessionId ? i.linkSessionId : null;
    return {
      userId,
      hcId: i.hcId,
      type: i.type,
      day: dayFor(endedAt),
      startedAt: new Date(i.startedAt),
      endedAt,
      kcal: i.kcal,
      hrAvg: i.hrAvg,
      hrMax: i.hrMax,
      hrSamples: i.hrSamples,
      distanceM: i.distanceM,
      steps: i.steps,
      source: i.source,
      workoutSessionId: link,
    };
  });

  // Sem alvo: ignora tanto o `hcId` repetido quanto a sessão que outra requisição
  // concorrente acabou de ligar. Essa segunda entra de novo, solta.
  const inserted = await db.insert(activity).values(rows).onConflictDoNothing().returning({ hcId: activity.hcId });
  const done = new Set(inserted.map((r) => r.hcId));
  const retry = rows.filter((r) => !done.has(r.hcId) && r.workoutSessionId != null);
  const again = retry.length
    ? await db
        .insert(activity)
        .values(retry.map((r) => ({ ...r, workoutSessionId: null })))
        .onConflictDoNothing()
        .returning({ hcId: activity.hcId })
    : [];
  return { created: inserted.length + again.length };
}

// ── Semana ───────────────────────────────────────────────────────────────

/** Sessões concluídas (dia do fim) e atividades soltas com dia em [from, to]. */
async function itemsBetween(db: Db, userId: string, from: string, to: string): Promise<ActivityItem[]> {
  const [sessions, activities] = await Promise.all([
    db
      .select({
        id: workoutSession.id,
        name: workout.name,
        startedAt: workoutSession.startedAt,
        completedAt: workoutSession.completedAt,
      })
      .from(workoutSession)
      .innerJoin(workout, eq(workout.id, workoutSession.workoutId))
      .where(
        and(
          eq(workoutSession.userId, userId),
          isNotNull(workoutSession.completedAt),
          // `day` é o dia do início: a véspera entra para pegar o treino que cruzou a meia-noite
          gte(workoutSession.day, previousDay(from)),
          lte(workoutSession.day, to),
        ),
      ),
    db
      .select()
      .from(activity)
      .where(and(eq(activity.userId, userId), gte(activity.day, from), lte(activity.day, to))),
  ]);

  const inRange = sessions
    .map((s) => ({ ...s, day: dayFor(s.completedAt!) }))
    .filter((s) => s.day >= from && s.day <= to);
  const ids = inRange.map((s) => s.id);
  const [sets, linked] = ids.length
    ? await Promise.all([
        db
          .select({ sessionId: setLog.sessionId, n: count() })
          .from(setLog)
          .where(and(inArray(setLog.sessionId, ids), eq(setLog.done, true)))
          .groupBy(setLog.sessionId),
        db.select().from(activity).where(inArray(activity.workoutSessionId, ids)),
      ])
    : [[], []];
  const setsBy = new Map(sets.map((s) => [s.sessionId, s.n]));
  const linkedBy = new Map(linked.map((a) => [a.workoutSessionId, a]));

  const items: ActivityItem[] = [
    ...inRange.map((s): ActivityItem => {
      const a = linkedBy.get(s.id);
      return {
        kind: "session",
        id: s.id,
        day: s.day,
        name: s.name,
        startedAt: s.startedAt.toISOString(),
        endedAt: s.completedAt!.toISOString(),
        setsDone: setsBy.get(s.id) ?? 0,
        kcal: a?.kcal ?? null,
        linkedActivityId: a?.id ?? null,
      };
    }),
    ...activities
      .filter((a) => a.workoutSessionId == null)
      .map(
        (a): ActivityItem => ({
          kind: "imported",
          id: a.id,
          day: a.day,
          type: a.type,
          startedAt: a.startedAt.toISOString(),
          endedAt: a.endedAt.toISOString(),
          kcal: a.kcal,
          source: a.source,
        }),
      ),
  ];
  return items.sort((a, b) => b.endedAt.localeCompare(a.endedAt));
}

/** kcal e minutos de itens. Atividade ligada já está dentro da sessão. */
function totalsOf(items: ActivityItem[]): { kcal: number; minutes: number } {
  const kcal = items.reduce((acc, i) => acc + (i.kcal ?? 0), 0);
  const ms = items.reduce((acc, i) => acc + (Date.parse(i.endedAt) - Date.parse(i.startedAt)), 0);
  return { kcal, minutes: Math.round(ms / 60_000) };
}

function kcalPerDay(items: ActivityItem[], days: string[]): number[] {
  return days.map((d) => items.filter((i) => i.day === d).reduce((acc, i) => acc + (i.kcal ?? 0), 0));
}

async function firstWeek(db: Db, userId: string): Promise<string | null> {
  const [[s], [a]] = await Promise.all([
    db
      .select({ first: min(workoutSession.completedAt) })
      .from(workoutSession)
      .where(and(eq(workoutSession.userId, userId), isNotNull(workoutSession.completedAt))),
    db.select({ first: min(activity.day) }).from(activity).where(eq(activity.userId, userId)),
  ]);
  const days = [s?.first ? dayFor(s.first) : null, a?.first ?? null].filter((d): d is string => d != null);
  return days.length ? mondayOf(days.sort()[0]) : null;
}

/** `?week=`: ausente → segunda desta semana; precisa ser uma segunda válida. */
export function parseWeekStart(value: string | null, now = new Date()): string | null {
  if (value == null) return mondayOf(dayFor(now));
  if (!DAY_SCHEMA.safeParse(value).success) return null;
  return mondayOf(value) === value ? value : null;
}

export async function activityWeek(db: Db, userId: string, start: string, now = new Date()): Promise<ActivityWeek> {
  const days = weekDays(start);
  const prevStart = addDays(start, -7);
  const prevDays = weekDays(prevStart);
  const [items, first] = await Promise.all([itemsBetween(db, userId, prevStart, days[6]), firstWeek(db, userId)]);
  const current = items.filter((i) => i.day >= start);
  const previous = items.filter((i) => i.day < start);

  // Semana atual: a passada só até o mesmo dia da semana de hoje.
  const today = dayFor(now);
  const cutoff = days.includes(today) ? addDays(today, -7) : prevDays[6];

  return {
    start,
    days: days.map((d) => current.some((i) => i.day === d)),
    totals: totalsOf(current),
    previous: totalsOf(previous.filter((i) => i.day <= cutoff)),
    kcalByDay: kcalPerDay(current, days),
    prevKcalByDay: kcalPerDay(previous, prevDays),
    items: current,
    firstWeek: first,
  };
}

/** Semanas para a gaveta de escolha: da atual para trás, até a do primeiro registro. */
export async function activityWeeks(
  db: Db,
  userId: string,
  now = new Date(),
): Promise<{ start: string; kcal: number; count: number }[]> {
  const first = await firstWeek(db, userId);
  const current = mondayOf(dayFor(now));
  const starts = Array.from({ length: WEEKS_LISTED }, (_, i) => addDays(current, -7 * i)).filter(
    (s) => first != null && s >= first,
  );
  if (starts.length === 0) return [{ start: current, kcal: 0, count: 0 }];
  const items = await itemsBetween(db, userId, starts.at(-1)!, addDays(current, 6));
  return starts.map((start) => {
    const week = items.filter((i) => i.day >= start && i.day <= addDays(start, 6));
    return { start, kcal: totalsOf(week).kcal, count: week.length };
  });
}

// ── Dia com movimento ────────────────────────────────────────────────────

/** Fonte única de "treinou neste dia" (Hoje, semana, lembrete): sessão concluída no dia
 *  (dia do fim) dá o nome do treino; senão, a atividade solta mais recente dá o tipo.
 *  Atividade ligada conta pela sessão dela. */
export async function movedOn(db: Db, userId: string, day: string): Promise<{ name: string } | null> {
  const [session, [loose]] = await Promise.all([
    completedSessionOn(db, userId, day),
    db
      .select({ type: activity.type })
      .from(activity)
      .where(and(eq(activity.userId, userId), eq(activity.day, day), isNull(activity.workoutSessionId)))
      .orderBy(desc(activity.endedAt))
      .limit(1),
  ]);
  if (session) return { name: session.name };
  return loose ? { name: activityKind(loose.type).label } : null;
}

/** Todos os dias com movimento (meta da semana e streak), sem repetição. */
export async function movementDays(db: Db, userId: string): Promise<string[]> {
  const [sessions, loose] = await Promise.all([
    db
      .select({ completedAt: workoutSession.completedAt })
      .from(workoutSession)
      .where(and(eq(workoutSession.userId, userId), isNotNull(workoutSession.completedAt))),
    db
      .selectDistinct({ day: activity.day })
      .from(activity)
      .where(and(eq(activity.userId, userId), isNull(activity.workoutSessionId))),
  ]);
  return [...new Set([...sessions.map((s) => dayFor(s.completedAt!)), ...loose.map((a) => a.day)])];
}

// ── Detalhe e ações ──────────────────────────────────────────────────────

function toDetail(a: Activity): ActivityDetail {
  return {
    id: a.id,
    hcId: a.hcId,
    type: a.type,
    day: a.day,
    startedAt: a.startedAt.toISOString(),
    endedAt: a.endedAt.toISOString(),
    kcal: a.kcal,
    hrAvg: a.hrAvg,
    hrMax: a.hrMax,
    hrSamples: a.hrSamples,
    distanceM: a.distanceM,
    steps: a.steps,
    source: a.source,
    linkedSessionId: a.workoutSessionId,
  };
}

export async function getActivity(db: Db, userId: string, id: string): Promise<ActivityDetail | null> {
  const [a] = await db.select().from(activity).where(and(eq(activity.id, id), eq(activity.userId, userId)));
  return a ? toDetail(a) : null;
}

/** Apaga só no Bloomy: no Health Connect continua, e pode ser registrada de novo. */
export async function removeActivity(db: Db, userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(activity)
    .where(and(eq(activity.id, id), eq(activity.userId, userId)))
    .returning({ id: activity.id });
  return rows.length > 0;
}

/** Perfil → "Apagar atividades importadas": só no Bloomy; as sessões ligadas ficam, sem kcal. */
export async function deleteImportedActivities(db: Db, userId: string): Promise<void> {
  await db.delete(activity).where(eq(activity.userId, userId));
}

/** "desfazer": a atividade sai da sessão e volta a contar sozinha. */
export async function unlinkActivity(db: Db, userId: string, id: string): Promise<boolean> {
  const rows = await db
    .update(activity)
    .set({ workoutSessionId: null })
    .where(and(eq(activity.id, id), eq(activity.userId, userId)))
    .returning({ id: activity.id });
  return rows.length > 0;
}

export async function sessionWithActivity(
  db: Db,
  userId: string,
  sessionId: string,
): Promise<(SessionDetail & { name: string; activity: ActivityDetail | null }) | null> {
  const detail = await getSessionDetail(db, userId, sessionId);
  if (!detail?.session.completedAt) return null;
  const [[w], [a]] = await Promise.all([
    db.select({ name: workout.name }).from(workout).where(eq(workout.id, detail.session.workoutId)),
    db.select().from(activity).where(eq(activity.workoutSessionId, sessionId)),
  ]);
  return { ...detail, name: w?.name ?? "", activity: a ? toDetail(a) : null };
}
