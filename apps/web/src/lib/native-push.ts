"use client";

import { api, ApiError } from "@/lib/api";
import type { PushStatus } from "@/lib/push";
import { safeNextPath } from "@/lib/next-path";

/** Só roda dentro do app Capacitor: quem chama garante `isNativeApp()`, e os plugins
 *  entram por `import()` para o navegador nunca carregá-los. */

export const FCM_TOKEN_KEY = "bloomy:fcm-token";
const REGISTRATION_TIMEOUT_MS = 10_000;
/** `Importance.High` do plugin: som + heads-up. */
const IMPORTANCE_HIGH = 4;

// Devolve o plugin dentro de um objeto: o proxy do Capacitor tem um `then` falso, e
// uma promise resolvida direto com ele nunca termina.
const loadPush = async () => ({ push: (await import("@capacitor/push-notifications")).PushNotifications });
const loadLocal = async () => ({ local: (await import("@capacitor/local-notifications")).LocalNotifications });

function toStatus(receive: string): PushStatus {
  return receive === "granted" || receive === "denied" ? receive : "default";
}

export async function nativePushStatus(): Promise<PushStatus> {
  const { receive } = await (await loadPush()).push.checkPermissions();
  return toStatus(receive);
}

let channelsReady: Promise<void> | null = null;

/** Cria os canais Android `reminders` (FCM) e `rest` (alarme de descanso). Idempotente;
 *  usa o plugin de notificações locais para funcionar mesmo sem o push ter sido ligado.
 *  O canal não aceita padrão de vibração, só liga/desliga. */
export function ensureNativeChannels(): Promise<void> {
  channelsReady ??= (async () => {
    const { local } = await loadLocal();
    const base = { importance: IMPORTANCE_HIGH, vibration: true } as const;
    await local.createChannel({ id: "reminders", name: "Lembretes", ...base });
    await local.createChannel({ id: "rest", name: "Fim do descanso", ...base });
  })().catch((e) => {
    channelsReady = null;
    throw e;
  });
  return channelsReady;
}

async function waitForToken(push: Awaited<ReturnType<typeof loadPush>>["push"]): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const handles: { remove: () => Promise<void> }[] = [];
  try {
    return await new Promise<string>((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("FCM registration timed out")), REGISTRATION_TIMEOUT_MS);
      void (async () => {
        handles.push(await push.addListener("registration", (t) => resolve(t.value)));
        handles.push(
          await push.addListener("registrationError", (e) => reject(new Error(e.error))),
        );
        await push.register();
      })().catch(reject);
    });
  } finally {
    clearTimeout(timer);
    await Promise.all(handles.map((h) => h.remove()));
  }
}

export async function enableNativePush(): Promise<PushStatus> {
  const { push } = await loadPush();
  let { receive } = await push.checkPermissions();
  if (receive !== "granted") receive = (await push.requestPermissions()).receive;
  if (receive !== "granted") return toStatus(receive);

  await ensureNativeChannels();
  const token = await waitForToken(push);
  localStorage.setItem(FCM_TOKEN_KEY, token);
  await api.post("/api/push/fcm-tokens", { token });
  return "granted";
}

async function dropNativeToken(): Promise<void> {
  await (await loadPush()).push.unregister();
  localStorage.removeItem(FCM_TOKEN_KEY);
}

/** Servidor primeiro, como no web: se o `unregister` rodasse antes e o DELETE falhasse,
 *  a linha ficaria órfã. 404 = linha já apagada, é o estado desejado. */
export async function disableNativePush(): Promise<void> {
  const token = localStorage.getItem(FCM_TOKEN_KEY);
  if (token) {
    try {
      await api.del("/api/push/fcm-tokens", { token });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) throw error;
    }
  }
  await dropNativeToken();
}

/** Sem API: conta já excluída, sessão morta. */
export async function unsubscribeNativeLocal(): Promise<void> {
  try {
    await dropNativeToken();
  } catch {
    /* nada a fazer: a conta já foi excluída */
  }
}

/** Toque na notificação abre a rota; com o app aberto o FCM não exibe nada sozinho,
 *  então reexibe como notificação local (o toque nela também abre a rota).
 *  Os listeners nativos retêm o `pushNotificationActionPerformed` até alguém ouvir,
 *  então registrar após o WebView montar não perde o toque de partida a frio. */
export function listenNativeNotifications(open: (url: string) => void): () => void {
  const handles: Promise<{ remove: () => Promise<void> }>[] = [];
  let cancelled = false;

  void (async () => {
    const [{ push }, { local }] = await Promise.all([loadPush(), loadLocal()]);
    if (cancelled) return;
    handles.push(
      push.addListener("pushNotificationActionPerformed", (a) => {
        const url = a.notification.data?.url;
        open(safeNextPath(typeof url === "string" ? url : null, window.location.origin));
      }),
      push.addListener("pushNotificationReceived", (n) => {
        const url = safeNextPath(
          typeof n.data?.url === "string" ? n.data.url : null,
          window.location.origin,
        );
        void local
          .schedule({
            notifications: [
              {
                id: Math.floor(Math.random() * 2_000_000_000),
                title: n.title ?? "Bloomy",
                body: n.body ?? "",
                channelId: "reminders",
                extra: { url },
              },
            ],
          })
          .catch((e) => console.warn("[push] não foi possível exibir em primeiro plano", e));
      }),
      local.addListener("localNotificationActionPerformed", (a) => {
        const url = a.notification.extra?.url;
        open(safeNextPath(typeof url === "string" ? url : null, window.location.origin));
      }),
    );
  })().catch((e) => console.warn("[push] listeners nativos falharam", e));

  return () => {
    cancelled = true;
    for (const h of handles.splice(0)) void h.then((x) => x.remove());
  };
}
