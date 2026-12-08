import { formatMealItems } from "@/app/(app)/corpo/hooks/format";
import {
  MAIN_MEAL_TYPES,
  MEAL_LABELS,
  type IntakeSlot,
  type Meal,
  type MealType,
  type PillToday,
} from "@/lib/api-types";
import { formatDose } from "@/lib/dose";

/** Onde a refeição principal pendente aparece na Linha do dia (o app não guarda horário de refeição). */
export const MEAL_REFERENCE_TIME = { breakfast: "08:00", lunch: "12:00", dinner: "20:00" } as const;

export type TimelineItem = {
  key: string;
  time: string;
  kind: "med" | "pill" | "meal";
  title: string;
  subtitle: string;
  status: "done" | "late" | "now" | "todo";
  slot?: IntakeSlot;
  mealType?: MealType;
};

// hourCycle h23: com hour12:false, algumas versões de ICU devolvem "24:05".
const TIME_FMT = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Sao_Paulo",
});

/** "HH:mm" no fuso BR de um instante. */
export function brTime(date: Date): string {
  return TIME_FMT.format(date);
}

export function buildTimeline(input: {
  intakes: IntakeSlot[];
  pill: PillToday | null;
  meals: Meal[];
  pendingTypes: MealType[];
  now: string;
}): TimelineItem[] {
  const { intakes, pill, meals, pendingTypes, now } = input;
  const dueStatus = (taken: boolean, time: string) =>
    taken ? "done" : time < now ? "late" : "todo";

  const items: TimelineItem[] = [
    ...intakes.map((slot): TimelineItem => {
      const status = dueStatus(slot.taken, slot.time);
      const dose = formatDose(slot.doseAmount, slot.doseUnit);
      return {
        key: `med-${slot.medicationId}-${slot.time}`,
        time: slot.time,
        kind: "med",
        title: slot.name,
        subtitle: status === "late" ? `${dose} · atrasado` : dose,
        status,
        slot,
      };
    }),
    ...(pill
      ? [
          {
            key: "pill",
            time: pill.time,
            kind: "pill",
            title: "Pílula",
            subtitle: pill.label,
            status: dueStatus(pill.taken, pill.time),
          } satisfies TimelineItem,
        ]
      : []),
    ...meals.map(
      (m): TimelineItem => ({
        key: `meal-${m.id}`,
        time: brTime(new Date(m.createdAt)),
        kind: "meal",
        title: MEAL_LABELS[m.type],
        subtitle: formatMealItems(m.items),
        status: "done",
        mealType: m.type,
      }),
    ),
    ...MAIN_MEAL_TYPES.filter((t) => pendingTypes.includes(t)).map(
      (t): TimelineItem => ({
        key: `pending-${t}`,
        time: MEAL_REFERENCE_TIME[t as keyof typeof MEAL_REFERENCE_TIME],
        kind: "meal",
        title: MEAL_LABELS[t],
        subtitle: "ainda não registrado",
        status: "todo",
        mealType: t,
      }),
    ),
  ];

  // sort é estável: empate de horário mantém remédio, pílula, refeição.
  items.sort((a, b) => a.time.localeCompare(b.time));
  const next = items.find((i) => i.status === "todo");
  if (next) next.status = "now";
  return items;
}
