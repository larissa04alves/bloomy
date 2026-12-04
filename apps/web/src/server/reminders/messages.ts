/** Texto de cada notificação e a tela que ela abre.
 *
 *  Tom do produto: gentil e curto, sem cobrança — o mesmo do check-in da mente
 *  ("às 21h, sem cobrança"). Módulo puro, sem banco: só formata. */

import type { DueSlot } from "./slots";

export type Notification = {
  title: string;
  body: string;
  /** Deep link que o service worker abre no clique. */
  url: string;
  /** Agrupa notificações do mesmo tipo na bandeja em vez de empilhar. */
  tag: string;
};

export function notificationFor(slot: DueSlot): Notification {
  switch (slot.type) {
    case "water":
      return {
        title: "Hora da água 💧",
        body: "Um copo agora te deixa mais perto da meta.",
        url: "/home",
        tag: "water",
      };

    case "meds": {
      if (slot.refId.startsWith("stock:")) return lowStockNotification(slot);
      const n = slot.count ?? 1;
      return {
        title: "Hora do remédio",
        body: n === 1 ? "1 pra tomar agora." : `${n} pra tomar agora.`,
        url: "/saude",
        tag: "meds",
      };
    }

    case "workout":
      return {
        title: "Seu treino te espera",
        body: "Bora mexer o corpo?",
        url: "/treino",
        tag: "workout",
      };

    case "mind":
      return {
        title: "Como foi seu dia?",
        body: "Um check-in rápido, sem cobrança.",
        url: "/mente",
        tag: "mind",
      };

    case "appointments": {
      // O refId carrega o tipo de aviso no sufixo (`:1d` ou `:1h`) — ver `slots.ts`.
      const dayBefore = slot.refId.endsWith(":1d");
      const what = slot.refId.startsWith("exam:") ? "Exame" : "Consulta";
      const when = dayBefore ? "amanhã" : "em 1 hora";
      return {
        title: `${what} ${when}`,
        body: slot.label
          ? `${slot.label} às ${slot.slot}.`
          : `Não esqueça: ${when}.`,
        url: "/saude",
        // Uma tag por evento: dois compromissos no mesmo dia não se sobrescrevem.
        tag: slot.refId,
      };
    }

    case "pill":
      return {
        title: "Hora da pílula",
        body: slot.label ?? "",
        url: "/ciclo",
        tag: "pill",
      };

    case "cycle_soon":
      return {
        title:
          slot.soonKind === "pause"
            ? "Sua pausa começa em 2 dias"
            : "Sua menstruação deve vir em ~2 dias",
        body: "A previsão completa está no Ciclo.",
        url: "/ciclo",
        tag: "cycle_soon",
      };

    case "period_check":
      return {
        title: "Ainda menstruada?",
        body: "Registre como está hoje",
        url: "/ciclo",
        tag: "period_check",
      };
  }
}

function lowStockNotification(slot: DueSlot): Notification {
  const doses = slot.count ?? 0;
  const name = slot.label ?? "seu remédio";
  const whole = Math.floor(doses);
  const left = whole === 0 ? "resta menos de 1 dose" : whole === 1 ? "resta 1 dose" : `restam ${whole} doses`;
  return {
    title: "Estoque acabando",
    body: doses <= 0 ? `Acabou o estoque de ${name}.` : `${name}: ${left}. Hora de repor.`,
    url: "/saude",
    // Uma tag por remédio: dois acabando no mesmo dia não se sobrescrevem.
    tag: slot.refId,
  };
}

/** Treino em andamento sem série concluída há 2 horas. */
export function staleWorkoutNotification(workoutName: string): Notification {
  return {
    title: "Esqueceu de concluir o treino?",
    body: `${workoutName} está aberto e sem séries há mais de 2 horas.`,
    url: "/treino",
    tag: "workout-stale",
  };
}
