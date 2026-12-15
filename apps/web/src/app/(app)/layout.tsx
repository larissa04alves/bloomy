import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@bloomy/auth";
import { db } from "@bloomy/db";

import { PushSync } from "@/components/push-sync";
import { TabBar } from "@/components/tab-bar";
import { isCycleEnabled } from "@/server/cycle/service";
import { isOnboarded } from "@/server/onboarding/service";
import { PATHNAME_HEADER, loginPathFor } from "@/server/shared/login-redirect";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const h = await headers();
  const session = await auth.api.getSession({ headers: h });
  if (!session) redirect(loginPathFor(h.get(PATHNAME_HEADER)));
  // Segundo gate: quem nunca escolheu as metas passa pelo onboarding antes das abas.
  // `isOnboarded` só lê — `ensureProfile` viraria uma escrita a cada navegação.
  if (!(await isOnboarded(db, session.user.id))) redirect("/onboarding");

  const showCycle = await isCycleEnabled(db, session.user.id);

  return (
    <div className="flex min-h-app flex-col">
      {/* Respiro para o fim da página não ficar escondido atrás da ilha do TabBar. */}
      <main className="flex flex-1 flex-col pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <TabBar showCycle={showCycle} />
      <PushSync cycleEnabled={showCycle} />
    </div>
  );
}
