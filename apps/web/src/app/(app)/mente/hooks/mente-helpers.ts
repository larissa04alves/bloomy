import { MOOD_ORDER, type Checkin, type Mood, type WeekMood } from "@/lib/api-types";

/** Cor do ícone de humor na lista de registros (valência; do protótipo). */
export const MOOD_RECORD_COLOR: Record<Mood, string> = {
  sad: "#c76e9e",
  meh: "#d6a96b",
  neutral: "#d6a96b",
  good: "#7fc4a0",
  great: "#4e9c74",
};

const WEEKDAY_FMT = new Intl.DateTimeFormat("pt-BR", { weekday: "long" });
const SHORT_FMT = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/** Parse "YYYY-MM-DD" como data local (evita shift de UTC). */
function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function diffInDays(day: string, today: string): number {
  const ms = parseDay(today).getTime() - parseDay(day).getTime();
  return Math.round(ms / 86_400_000);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Hoje" / "Ontem" / dia-da-semana (2–6 dias) / "12 jul" (≥7 dias). */
export function relativeDay(day: string, today: string): string {
  const diff = diffInDays(day, today);
  if (diff <= 0) return "Hoje";
  if (diff === 1) return "Ontem";
  if (diff < 7) return capitalize(WEEKDAY_FMT.format(parseDay(day)));
  return SHORT_FMT.format(parseDay(day)).replace(" de ", " ").replace(".", "");
}

const TIME_FMT = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Hora local (America/Sao_Paulo) de um instante ISO — "HH:mm". */
export function timeOf(createdAt: string): string {
  return TIME_FMT.format(new Date(createdAt));
}

/** Humor em palavra, para leitores de tela. */
const MOOD_WORD: Record<Mood, string> = {
  sad: "muito pra baixo",
  meh: "pra baixo",
  neutral: "neutro",
  good: "bem",
  great: "ótimo",
};

/** Rótulo acessível de um dia da semana: "Segunda-feira: bem" / "...: sem registro". */
export function dayMoodLabel(day: string, mood: Mood | null): string {
  const weekday = capitalize(WEEKDAY_FMT.format(parseDay(day)));
  return `${weekday}: ${mood ? MOOD_WORD[mood] : "sem registro"}`;
}

const DAY_MONTH_FMT = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });

/** Rótulo acessível de um dia do mês: "7 de dezembro: bem" / "...: sem registro". */
export function monthDayMoodLabel(day: string, mood: Mood | null): string {
  return `${DAY_MONTH_FMT.format(parseDay(day))}: ${mood ? MOOD_WORD[mood] : "sem registro"}`;
}

/** Frase gentil da semana: celebra o leve, acolhe o difícil, nunca cobra. */
export function weekSentence(days: WeekMood[]): string {
  const moods = days.map((d) => d.mood).filter((m): m is Mood => m !== null);
  if (moods.length === 0) return "Sua semana vai aparecer aqui 🌱";
  if (moods.length === 1) return "Começando a semana no seu ritmo 🌱";
  const positive = moods.filter((m) => m === "good" || m === "great").length;
  const heavy = moods.filter((m) => m === "sad" || m === "meh").length;
  if (positive > heavy) return "Mais dias leves que pesados essa semana 🌿";
  if (heavy > positive) return "Semana mais puxada — tá tudo bem sentir isso 💜";
  return "Uma semana de altos e baixos — e você apareceu do mesmo jeito 💛";
}

/** Grade do mês (começa na segunda): `leading` espaços antes do dia 1 e cada dia com seu humor. */
export function monthMoods(
  month: string,
  checkins: Checkin[],
): { leading: number; days: { day: string; mood: Mood | null }[] } {
  const [y, m] = month.split("-").map(Number);
  const moodByDay = new Map(checkins.map((c) => [c.day, c.mood]));
  const count = new Date(y, m, 0).getDate();
  const days = Array.from({ length: count }, (_, i) => {
    const day = `${month}-${String(i + 1).padStart(2, "0")}`;
    return { day, mood: moodByDay.get(day) ?? null };
  });
  return { leading: (new Date(y, m - 1, 1).getDay() + 6) % 7, days };
}

/** Ansiedade de cada dia da semana, na ordem de `week`; sem registro = null. */
export function weekAnxiety(checkins: Checkin[], week: string[]): (number | null)[] {
  const byDay = new Map(checkins.map((c) => [c.day, c.anxiety]));
  return week.map((d) => byDay.get(d) ?? null);
}

// Semana seg→dom, com o artigo de cada dia.
const PEAK_DAY = ["na segunda", "na terça", "na quarta", "na quinta", "na sexta", "no sábado", "no domingo"];

/** "Mais agitada na quarta" — o dia de maior ansiedade; null com menos de 2 registros. */
export function anxietyPeakLabel(values: (number | null)[]): string | null {
  if (values.filter((v) => v !== null).length < 2) return null;
  let peak = -1;
  values.forEach((v, i) => {
    if (v !== null && (peak < 0 || v > (values[peak] as number))) peak = i;
  });
  return `Mais agitada ${PEAK_DAY[peak]}`;
}
