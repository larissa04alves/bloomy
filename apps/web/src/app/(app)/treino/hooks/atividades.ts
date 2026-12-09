import { activityKind } from "@/lib/activity-types";
import type { ActivityItem, ActivityWeek } from "@/lib/api-types";
import { addDays, daysBetween, weekDays } from "@/server/shared/day";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const KCAL = new Intl.NumberFormat("pt-BR");
const TIME = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

const parts = (day: string) => day.split("-").map(Number) as [number, number, number];

/** "7 – 13 dez" / "30 nov – 6 dez", e quantas semanas atrás. */
export function weekLabel(start: string, today: string): { range: string; relative: string } {
  const end = addDays(start, 6);
  const [, sm, sd] = parts(start);
  const [, em, ed] = parts(end);
  const range = sm === em ? `${sd} – ${ed} ${MONTHS[em - 1]}` : `${sd} ${MONTHS[sm - 1]} – ${ed} ${MONTHS[em - 1]}`;
  const ago = Math.round(daysBetween(start, weekDays(today)[0]) / 7);
  const relative = ago <= 0 ? "Esta semana" : ago === 1 ? "Semana passada" : `Há ${ago} semanas`;
  return { range, relative };
}

/** "Hoje", "Ontem" ou "Seg, 7". */
export function dayLabel(day: string, today: string): string {
  if (day === today) return "Hoje";
  if (day === addDays(today, -1)) return "Ontem";
  const [y, m, d] = parts(day);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d}`;
}

/** Agrupa mantendo a ordem dos itens (mais recente primeiro). */
export function groupByDay(
  items: ActivityItem[],
  today: string,
): { day: string; label: string; items: ActivityItem[] }[] {
  const groups: { day: string; label: string; items: ActivityItem[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last?.day === item.day) last.items.push(item);
    else groups.push({ day: item.day, label: dayLabel(item.day, today), items: [item] });
  }
  return groups;
}

/** 52 → "52 min"; 60 → "1h"; 157 → "2h 37min". */
export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const rest = min % 60;
  return rest ? `${Math.floor(min / 60)}h ${rest}min` : `${Math.floor(min / 60)}h`;
}

export function formatKcal(kcal: number): string {
  return `${KCAL.format(kcal)} kcal`;
}

/** Comparação com a semana anterior em tinta neutra: a seta dá a direção. */
export function variation(
  cur: number,
  prev: number,
  unit: "kcal" | "min",
): { dir: "up" | "down" | "same"; text: string } {
  const diff = cur - prev;
  if (diff === 0) return { dir: "same", text: "igual à semana passada" };
  const amount = unit === "kcal" ? formatKcal(Math.abs(diff)) : formatMinutes(Math.abs(diff));
  return diff > 0 ? { dir: "up", text: `${amount} a mais` } : { dir: "down", text: `${amount} a menos` };
}

const WEEKDAY_PAST = ["segunda passada", "terça passada", "quarta passada", "quinta passada", "sexta passada", "sábado passado", "domingo passado"];

/** Com o que a semana é comparada: a atual, até o mesmo dia da passada; as outras, a anterior inteira. */
export function comparedTo(start: string, today: string): string {
  const i = weekDays(start).indexOf(today);
  return i < 0 ? "a semana anterior" : `até ${WEEKDAY_PAST[i]}`;
}

export function itemLabel(item: ActivityItem): string {
  return item.kind === "session" ? item.name : activityKind(item.type).label;
}

/** Sessões do Bloomy contam como "Musculação". */
export function mostPracticed(items: ActivityItem[]): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const label = item.kind === "session" ? "Musculação" : activityKind(item.type).label;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

export function kcalOn(week: ActivityWeek, day: string): number {
  const i = weekDays(week.start).indexOf(day);
  return i < 0 ? 0 : (week.kcalByDay[i] ?? 0);
}

export function minutesBetween(startedAt: string, endedAt: string): number {
  return Math.max(1, Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / 60_000));
}

/** "52 min · 486 kcal" / "48 min · 18 séries · 310 kcal". */
export function itemDetail(item: ActivityItem): string {
  const parts = [formatMinutes(minutesBetween(item.startedAt, item.endedAt))];
  if (item.kind === "session") parts.push(item.setsDone === 1 ? "1 série" : `${item.setsDone} séries`);
  if (item.kcal != null) parts.push(formatKcal(item.kcal));
  return parts.join(" · ");
}

/** Horário no fuso BR: "18:10". */
export function timeOf(iso: string): string {
  return TIME.format(new Date(iso));
}

/** Cabeçalho do detalhe: "Hoje · 18:10 – 19:02". */
export function detailSubtitle(day: string, startedAt: string, endedAt: string, today: string): string {
  return `${dayLabel(day, today)} · ${timeOf(startedAt)} – ${timeOf(endedAt)}`;
}

const LOAD = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** Séries feitas de um exercício: "4 × 10 · 30 kg" (reps e carga da primeira feita). */
export function exerciseSummary(sets: { done: boolean; reps: number | null; load: number | null }[]): string | null {
  const done = sets.filter((s) => s.done);
  if (done.length === 0) return null;
  const [first] = done;
  const reps = first.reps != null ? `${done.length} × ${first.reps}` : `${done.length} séries`;
  return first.load != null ? `${reps} · ${LOAD.format(first.load)} kg` : reps;
}

/** Ritmo médio: 7'53" por km. */
export function pace(durationMs: number, distanceM: number): string {
  const secPerKm = Math.floor(durationMs / 1000 / (distanceM / 1000));
  return `${Math.floor(secPerKm / 60)}'${String(secPerKm % 60).padStart(2, "0")}"`;
}

/** Curva de FC em SVG (viewBox width × height), da esquerda para a direita. */
export function hrPath(samples: number[], width: number, height: number): string | null {
  if (samples.length < 2) return null;
  const lo = Math.min(...samples);
  const span = Math.max(...samples) - lo || 1;
  const pad = 6;
  const step = width / (samples.length - 1);
  return samples
    .map((v, i) => {
      const x = Math.round(i * step * 10) / 10;
      const y = Math.round((height - pad - ((v - lo) / span) * (height - 2 * pad)) * 10) / 10;
      return `${i === 0 ? "M" : "L"}${x},${y}`;
    })
    .join(" ");
}

/** Tablet: o detalhe é coluna e acompanha a semana carregada. */
export function tabletSelection(
  week: ActivityWeek | null,
  selectedId: string | null,
  loading: boolean,
): { action: "none" } | { action: "close" } | { action: "open"; item: ActivityItem } {
  // Durante o reload (ex.: logo depois de remover) a semana ainda é a velha.
  if (!week || loading) return { action: "none" };
  const first = week.items[0];
  if (!first) return selectedId ? { action: "close" } : { action: "none" };
  if (selectedId && week.items.some((i) => i.id === selectedId)) return { action: "none" };
  return { action: "open", item: first };
}
