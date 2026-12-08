import "server-only";

import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

import { env } from "@bloomy/env/server";

const APP_NAME = "bloomy-fcm";

export function fcmReady(): boolean {
  return Boolean(env.FIREBASE_SERVICE_ACCOUNT_BASE64);
}

/** Inicializa o app Firebase uma vez por instância (o `getApps` cobre o hot reload). */
function fcmApp(): App {
  const existing = getApps().find((app) => app.name === APP_NAME);
  if (existing) return existing;
  const serviceAccount = JSON.parse(
    Buffer.from(env.FIREBASE_SERVICE_ACCOUNT_BASE64!, "base64").toString("utf8"),
  );
  return initializeApp({ credential: cert(serviceAccount) }, APP_NAME);
}

/** Token que o FCM não aceita mais (app desinstalado, token trocado): a linha deve sair. */
const GONE_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

export function fcmOutcome(error: unknown): "gone" | "failed" {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && GONE_CODES.has(code) ? "gone" : "failed";
}

export async function sendFcm(
  token: string,
  message: { title: string; body: string; url: string; tag: string },
  ttlSeconds: number,
): Promise<"sent" | "gone" | "failed"> {
  try {
    await getMessaging(fcmApp()).send({
      token,
      notification: { title: message.title, body: message.body },
      data: { url: message.url, tag: message.tag },
      android: {
        // Prioridade alta fura o Doze, como `urgency: "high"` no Web Push.
        priority: "high",
        // A SDK espera milissegundos, apesar de a doc dizer segundos.
        ttl: ttlSeconds * 1000,
        notification: { tag: message.tag, channelId: "reminders" },
      },
    });
    return "sent";
  } catch (error) {
    const outcome = fcmOutcome(error);
    // Sem token no log: identifica o aparelho, tratado como dado pessoal.
    if (outcome === "failed") {
      console.error(`[fcm] falha ao enviar (${(error as { code?: string }).code ?? "sem código"})`);
    }
    return outcome;
  }
}
