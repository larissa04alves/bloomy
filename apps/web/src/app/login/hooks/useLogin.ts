"use client";

import { useCallback, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { isNativeApp } from "@/lib/native";
import { toastError } from "@/lib/toast";

import { DEFAULT_NEXT, safeNextPath } from "@/lib/next-path";

/** Para onde voltar depois de autenticar: a rota que o 401 guardou, se for segura. */
function getCallbackURL(): string {
  if (typeof window === "undefined") return DEFAULT_NEXT;
  const next = new URLSearchParams(window.location.search).get("next");
  return safeNextPath(next, window.location.origin);
}

const GOOGLE_ERROR_MESSAGE = "Não foi possível continuar com o Google. Tente de novo.";

let socialLoginReady = false;

/**
 * Login dentro do app Android: o Google bloqueia OAuth por redirect em WebView,
 * então usa o seletor de contas nativo e entrega o idToken ao better-auth.
 * Devolve false se o usuário cancelou o seletor.
 */
async function signInWithNativeGoogle(): Promise<boolean> {
  // Lida direto de process.env, padrão do client (ver lib/push.ts).
  const webClientId = process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) throw new Error("NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID ausente");

  const { SocialLogin } = await import("@capgo/capacitor-social-login");
  if (!socialLoginReady) {
    await SocialLogin.initialize({
      google: { webClientId, skipAuthOnlyAuthorizationAfterSignIn: true },
    });
    socialLoginReady = true;
  }

  let idToken: string | null | undefined;
  try {
    const res = await SocialLogin.login({ provider: "google", options: {} });
    // Modo offline não traz idToken; aqui é sempre online (default).
    idToken = "idToken" in res.result ? res.result.idToken : null;
  } catch (e) {
    if ((e as { code?: string }).code === "USER_CANCELLED") return false;
    throw e;
  }
  if (!idToken) throw new Error("Google não retornou idToken");

  const { error } = await authClient.signIn.social({
    provider: "google",
    idToken: { token: idToken },
  });
  if (error) throw error;
  // O fluxo com idToken não redireciona: navega aqui.
  window.location.assign(getCallbackURL());
  return true;
}

/** Tela de login: só Google — e-mail/senha está desligado no `@bloomy/auth`. */
export function useLogin() {
  const [pending, setPending] = useState(false);

  const signInWithGoogle = useCallback(async () => {
    setPending(true);
    try {
      if (isNativeApp()) {
        if (!(await signInWithNativeGoogle())) setPending(false);
        return;
      }
      // Sucesso navega pro consentimento do Google (troca de página); só o
      // erro (rede, ou provider sem credenciais configuradas) chega aqui.
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: getCallbackURL(),
      });
      if (error) {
        setPending(false);
        toastError(error, GOOGLE_ERROR_MESSAGE);
      }
    } catch (e) {
      setPending(false);
      toastError(e, GOOGLE_ERROR_MESSAGE);
    }
  }, []);

  return { pending, signInWithGoogle };
}
