import { api } from "@/lib/api";
import { isNativeApp } from "@/lib/native";
import { SW_PATH } from "@/lib/push";

type Deps = {
  /** Endpoint de push deste aparelho, ou `null` se ele não está inscrito. */
  endpoint: () => Promise<string | null>;
  post: (body: { endsAt: number; endpoint: string }) => Promise<void>;
  del: () => Promise<void>;
};

/** Fila: cada chamada só sai depois da anterior terminar. Sem ela, "Pular" logo
 *  depois de concluir a série manda o cancelamento enquanto o agendamento ainda está
 *  em voo — o cancelamento não acha nada, o agendamento grava depois, e o aviso do
 *  descanso pulado chega. No web, a guarda por `messageId` no servidor só vale se a
 *  ordem de chegada for a do app.
 *
 *  Workaround declarado: erro aqui só vai para o console. O descanso no app não pode
 *  quebrar por falha de rede ou do aparelho, e o bipe dentro do app continua valendo. */
function createAlarmQueue() {
  let queue: Promise<void> = Promise.resolve();
  return (label: string, op: () => Promise<void>) => {
    queue = queue.then(async () => {
      try {
        await op();
      } catch (error) {
        console.warn(`[rest-alarm] não foi possível ${label} o aviso`, error);
      }
    });
    return queue;
  };
}

/** Cliente do alarme de fim do descanso no navegador (Web Push via servidor). */
export function createRestAlarmClient(deps: Deps) {
  const run = createAlarmQueue();

  return {
    /** Agenda (ou reajusta) o push de fim do descanso para este aparelho. */
    schedule: (endsAt: number) =>
      run("agendar", async () => {
        const endpoint = await deps.endpoint();
        if (endpoint) await deps.post({ endsAt, endpoint });
      }),
    /** Descanso pulado ou sessão concluída: o push agendado não deve chegar. */
    cancel: () => run("cancelar", deps.del),
  };
}

/** Atraso do alarme local: um fim natural com a tela de treino aberta cancela antes
 *  (`restEndedInApp`), e a tela já apitou sozinha. Maior que a tolerância de
 *  `isLateFinish` (`treino/hooks/rest.ts`) mais a latência do cancelamento. */
export const NATIVE_REST_DELAY_MS = 2500;
/** Id fixo: cada reagendamento substitui a notificação anterior. */
const REST_NOTIFICATION_ID = 1;

/** Cliente do alarme no app Android: notificação local agendada no aparelho. */
export function createNativeRestAlarmClient(deps: {
  schedule: (at: Date) => Promise<void>;
  cancel: () => Promise<void>;
}) {
  const run = createAlarmQueue();

  return {
    schedule: (endsAt: number) =>
      run("agendar", () => deps.schedule(new Date(endsAt + NATIVE_REST_DELAY_MS))),
    cancel: () => run("cancelar", deps.cancel),
  };
}

// Devolve o plugin dentro de um objeto: o proxy do Capacitor tem um `then` falso, e
// uma promise resolvida direto com ele nunca termina.
const loadLocal = async () => ({ local: (await import("@capacitor/local-notifications")).LocalNotifications });

async function scheduleNative(at: Date): Promise<void> {
  const { ensureNativeChannels } = await import("@/lib/native-push");
  await ensureNativeChannels();
  const { local } = await loadLocal();
  let { display } = await local.checkPermissions();
  if (display !== "granted") display = (await local.requestPermissions()).display;
  if (display !== "granted") {
    console.warn("[rest-alarm] notificações negadas: sem aviso do descanso com a tela apagada");
    return;
  }
  await local.schedule({
    notifications: [
      {
        id: REST_NOTIFICATION_ID,
        title: "Descanso acabou",
        body: "Bora para a próxima série.",
        channelId: "rest",
        extra: { url: "/treino" },
        schedule: { at, allowWhileIdle: true },
      },
    ],
  });
}

async function cancelNative(): Promise<void> {
  await (await loadLocal()).local.cancel({ notifications: [{ id: REST_NOTIFICATION_ID }] });
}

async function deviceEndpoint(): Promise<string | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration(SW_PATH);
  const subscription = await registration?.pushManager.getSubscription();
  return subscription?.endpoint ?? null;
}

const webClient = createRestAlarmClient({
  endpoint: deviceEndpoint,
  post: (body) => api.post("/api/rest-alarm", body),
  del: () => api.del("/api/rest-alarm"),
});
const nativeClient = createNativeRestAlarmClient({ schedule: scheduleNative, cancel: cancelNative });

// Escolha a cada chamada, não no load do módulo: SSR e ordem de import não a congelam.
const pick = () => (isNativeApp() ? nativeClient : webClient);

export const scheduleRestAlarm = (endsAt: number) => pick().schedule(endsAt);
export const cancelRestAlarm = () => pick().cancel();

/** Fim natural com a tela visível: a tela já apitou, a notificação local não deve tocar.
 *  No navegador não faz nada (o service worker já barra o push do mesmo instante). */
export function restEndedInApp(): void {
  if (shouldCancelOnNaturalEnd(isNativeApp(), document.visibilityState)) void nativeClient.cancel();
}

/** Com a tela apagada o tick também roda, mas ninguém ouviu o bipe: a notificação
 *  local é o único aviso e não pode ser cancelada (mesma regra do `workoutVisible` do sw.js). */
export function shouldCancelOnNaturalEnd(
  native: boolean,
  visibility: DocumentVisibilityState,
): boolean {
  return native && visibility === "visible";
}
