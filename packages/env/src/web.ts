import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  client: {
    // Base pública do R2 p/ os GIFs do catálogo (ex.: https://pub-xxxx.r2.dev).
    // Opcional: sem ela o catálogo ainda funciona (GIF cai no fallback de ícone).
    NEXT_PUBLIC_EXERCISE_GIF_BASE: z.url().optional(),
    // Mesma chave pública do VAPID_PUBLIC_KEY do server: o navegador precisa dela
    // para chamar `pushManager.subscribe()`. Sem ela, a tela não oferece opt-in.
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(1).optional(),
    // Mesmo valor de GOOGLE_CLIENT_ID: o seletor de contas nativo (app Android)
    // precisa dele como `webClientId`. Sem ela, o login Google no app falha.
    NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID: z.string().min(1).optional(),
  },
  runtimeEnv: {
    NEXT_PUBLIC_EXERCISE_GIF_BASE: process.env.NEXT_PUBLIC_EXERCISE_GIF_BASE,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
