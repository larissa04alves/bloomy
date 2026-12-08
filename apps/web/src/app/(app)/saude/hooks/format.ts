import type { AppointmentInput, ExamStatus, Medication } from "@/lib/api-types";
import { dosesLeft } from "@/lib/dose";
import { addDays } from "@/server/shared/day";

const MONTHS_PT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
const WEEKDAYS_PT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** "hoje" | "amanhã" | "em N dias" | "em N semanas" (nunca no passado → "hoje"). */
export function relativeDays(iso: string, now: Date = new Date()): string {
  const diff = Math.round(
    (startOfDay(new Date(iso)).getTime() - startOfDay(now).getTime()) /
      86_400_000,
  );
  if (diff <= 0) return "hoje";
  if (diff === 1) return "amanhã";
  if (diff < 14) return `em ${diff} dias`;
  return `em ${Math.round(diff / 7)} semanas`;
}

/** "jul" */
export function monthShort(iso: string): string {
  return MONTHS_PT[new Date(iso).getMonth()];
}

export function addMonthsIso(months: number, now: Date = new Date()): string {
  const d = new Date(now);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

/** "qui, 16" */
export function weekdayDay(iso: string): string {
  const d = new Date(iso);
  return `${WEEKDAYS_PT[d.getDay()]}, ${d.getDate()}`;
}

/** "14h" ou "14h30" */
export function hourLabel(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes();
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}

/** "05/07" (histórico) */
export function dayMonth(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "2x ao dia · 08:00, 20:00" */
export function frequencyLabel(times: string[]): string {
  return `${times.length}x ao dia · ${times.join(", ")}`;
}

/** Classe de cor do texto de status do exame (Regra do Sem-Vermelho). */
export function examStatusTone(status: ExamStatus): string {
  switch (status) {
    case "to_schedule":
      return "text-coral";
    case "scheduled":
      return "text-lilac-deep";
    case "awaiting_result":
      return "text-green-deep";
    case "completed":
      return "text-ink-read";
  }
}

type Datable = { scheduledAt: string | null; suggestedAt: string | null };

function whenMs(x: Datable): number {
  const iso = x.scheduledAt ?? x.suggestedAt;
  return iso ? new Date(iso).getTime() : Number.POSITIVE_INFINITY;
}

/** Ordena ativos asc por scheduledAt ?? suggestedAt (null vai pro fim). */
export function sortByWhen<T extends Datable>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aMs = whenMs(a);
    const bMs = whenMs(b);
    const aHasDate = aMs !== Number.POSITIVE_INFINITY;
    const bHasDate = bMs !== Number.POSITIVE_INFINITY;

    if (aHasDate !== bHasDate) return aHasDate ? -1 : 1;
    if (!aHasDate) return 0;
    return aMs - bMs;
  });
}

/** Ordena concluídos desc por completedAt (null por último). */
export function byCompletedDesc<T extends { completedAt: string | null }>(
  items: T[],
): T[] {
  const ms = (x: { completedAt: string | null }) =>
    x.completedAt ? new Date(x.completedAt).getTime() : 0;
  return [...items].sort((a, b) => ms(b) - ms(a));
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Junta data + hora/minuto (strings "HH"/"MM") num instante ISO (hora local). */
export function combineDateTime(
  date: Date,
  hour: string,
  minute: string,
): string {
  const d = new Date(date);
  d.setHours(Number(hour), Number(minute), 0, 0);
  return d.toISOString();
}

/** ISO → { date, hour, minute } para prefill (null → data indefinida, hora padrão 09:00). */
export function splitDateTime(iso: string | null): {
  date: Date | undefined;
  hour: string;
  minute: string;
} {
  if (!iso) return { date: undefined, hour: "09", minute: "00" };
  const d = new Date(iso);
  return { date: d, hour: pad2(d.getHours()), minute: pad2(d.getMinutes()) };
}

/** Horas "00".."23". */
export const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => pad2(i));

/** Minutos de 5 em 5 ("00".."55") + `extra` se cair fora do passo (edição preserva o valor). */
export function minuteOptions(extra?: string): string[] {
  const base = Array.from({ length: 12 }, (_, i) => pad2(i * 5));
  if (extra && !base.includes(extra)) return [...base, extra].sort();
  return base;
}

let tempIdSeq = 0;

export function tempId(): string {
  tempIdSeq += 1;
  return `temp-${Date.now()}-${tempIdSeq}`;
}

/** Prazo do "a agendar": "keep" = mantém o `suggestedAt` atual; null = sem prazo; N = hoje + N meses. */
export type AppointmentDue = "keep" | null | 1 | 3 | 6 | 12;

export type AppointmentDraft = {
  professional: string;
  specialty: string;
  location: string;
  remindDayBefore: boolean;
  status: AppointmentInput["status"];
  due: AppointmentDue;
  date?: Date;
  hour: string;
  minute: string;
  currentSuggestedAt: string | null;
};

/** Formulário do modal → corpo da API. `null` quando uma consulta agendada ainda não tem data.
 *  "A agendar" não leva horário, local nem lembrete: esses campos só existem na agendada. */
export function buildAppointmentInput(
  d: AppointmentDraft,
  now: Date = new Date(),
): AppointmentInput | null {
  const base = { professional: d.professional.trim(), specialty: d.specialty.trim() };
  if (d.status === "to_schedule") {
    return {
      ...base,
      status: "to_schedule",
      scheduledAt: null,
      suggestedAt:
        d.due === "keep" ? d.currentSuggestedAt : d.due === null ? null : addMonthsIso(d.due, now),
    };
  }
  if (!d.date) return null;
  return {
    ...base,
    status: "scheduled",
    scheduledAt: combineDateTime(d.date, d.hour, d.minute),
    suggestedAt: d.currentSuggestedAt,
    location: d.location.trim(),
    remindDayBefore: d.remindDayBefore,
  };
}

/** Dias de folga entre "compre até" e o fim do estoque. */
const BUY_MARGIN_DAYS = 3;
/** A barra do estoque mostra os dias restantes sobre este total. */
const STOCK_BAR_DAYS = 30;

export type StockForecast =
  | { kind: "none" }
  | { kind: "empty" }
  | { kind: "ok"; daysLeft: number; perDay: number; buyBy: string; ratio: number };

/** Quando o estoque acaba, a partir das doses por dia (um horário = uma dose). */
export function stockForecast(med: Medication, today: string): StockForecast {
  if (med.stock === null || med.times.length === 0) return { kind: "none" };
  if (med.stock <= 0) return { kind: "empty" };
  const perDay = med.times.length;
  const daysLeft = Math.floor(dosesLeft(med.stock, med.doseAmount) / perDay);
  return {
    kind: "ok",
    daysLeft,
    perDay,
    buyBy: addDays(today, Math.max(0, daysLeft - BUY_MARGIN_DAYS)),
    ratio: Math.min(1, daysLeft / STOCK_BAR_DAYS),
  };
}

const stockOrder = (f: StockForecast) =>
  f.kind === "empty" ? -1 : f.kind === "ok" ? f.daysLeft : Number.MAX_SAFE_INTEGER;

/** Remédios com a previsão, os que acabam antes primeiro (sem estoque cadastrado por último). */
export function stockRows(medications: Medication[], today: string) {
  return medications
    .map((med) => ({ med, forecast: stockForecast(med, today) }))
    .sort((a, b) => stockOrder(a.forecast) - stockOrder(b.forecast));
}

/** "2026-12-18" → "18/dez" */
export function buyByLabel(day: string): string {
  return `${Number(day.slice(8, 10))}/${MONTHS_PT[Number(day.slice(5, 7)) - 1]}`;
}

/** "acaba hoje" | "acaba em ~1 dia" | "acaba em ~N dias" */
export function daysLeftLabel(daysLeft: number): string {
  if (daysLeft <= 0) return "acaba hoje";
  return `acaba em ~${daysLeft} ${daysLeft === 1 ? "dia" : "dias"}`;
}
