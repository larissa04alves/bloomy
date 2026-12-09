import type { Metadata } from "next";

import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr";

export const metadata: Metadata = {
  title: "Política de privacidade · Bloomy",
};

/** Pública, fora do `(app)`: o diálogo de permissão do Health Connect abre esta URL
 *  (`health_connect_privacy_policy_url` no APK) sem login. */
export default function PrivacidadePage() {
  return (
    <main className="mx-auto flex min-h-app max-w-160 flex-col gap-4 px-5.5 pt-8 pb-10">
      <header className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-xs font-bold text-green-deep">
          <ShieldCheckIcon size={18} weight="fill" />
          Seus dados, são só seus
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Política de privacidade</h1>
        <p className="text-sm text-ink-read">
          O Bloomy é um app pessoal de bem-estar. Esta página explica o que ele guarda, para que
          serve e como você apaga.
        </p>
      </header>

      <section className="rounded-card bg-white p-4 shadow-card-sm">
        <h2 className="font-display text-base font-bold text-ink">
          O que o Bloomy lê do Health Connect
        </h2>
        <ul className="list-disc space-y-1 pt-2 pl-5 text-sm text-ink-read">
          <li>Seus exercícios: o tipo, o início e o fim.</li>
          <li>Durante cada exercício: calorias gastas, frequência cardíaca, distância e passos.</li>
        </ul>
        <p className="pt-2 text-sm text-ink-read">
          A leitura só acontece quando você abre “Registrar atividade”, e o Bloomy só guarda as
          atividades que você marcar. Ele nunca escreve nada no Health Connect.
        </p>
      </section>

      <section className="rounded-card bg-white p-4 shadow-card-sm">
        <h2 className="font-display text-base font-bold text-ink">Para que serve</h2>
        <p className="pt-2 text-sm text-ink-read">
          Mostrar suas atividades na tela Treino, com calorias, tempo e frequência cardíaca, e
          contar o dia como dia de treino na Hoje, na meta da semana e na sequência.
        </p>
      </section>

      <section className="rounded-card bg-white p-4 shadow-card-sm">
        <h2 className="font-display text-base font-bold text-ink">Onde fica</h2>
        <ul className="list-disc space-y-1 pt-2 pl-5 text-sm text-ink-read">
          <li>Só na sua conta do Bloomy. Ninguém mais vê o que você registra.</li>
          <li>Nada é vendido, compartilhado com outras empresas ou usado para anúncio.</li>
          <li>
            O resto do que você registra no app (água, refeições, treinos, ciclo) e os dados do
            login com Google (nome, e-mail e foto) seguem a mesma regra.
          </li>
        </ul>
      </section>

      <section className="rounded-card bg-white p-4 shadow-card-sm">
        <h2 className="font-display text-base font-bold text-ink">Como apagar</h2>
        <ul className="list-disc space-y-1 pt-2 pl-5 text-sm text-ink-read">
          <li>Uma atividade: abra a atividade na tela Treino e toque em “Remover atividade”.</li>
          <li>Todas as atividades importadas: Perfil, seção Treino, “Apagar atividades importadas”.</li>
          <li>Tudo: excluir a conta no Perfil apaga todos os seus dados do Bloomy.</li>
        </ul>
        <p className="pt-2 text-sm text-ink-read">
          Apagar no Bloomy não apaga nada no Health Connect nem no seu relógio.
        </p>
      </section>

      <section className="rounded-card bg-white p-4 shadow-card-sm">
        <h2 className="font-display text-base font-bold text-ink">Como tirar a permissão</h2>
        <p className="pt-2 text-sm text-ink-read">
          Nas configurações do Android, abra Health Connect, Permissões de apps, Bloomy, e desligue
          o que quiser. O Bloomy para de ler na hora.
        </p>
      </section>

      <p className="text-xs text-ink-faint">Atualizada em 9 de dezembro de 2026.</p>
    </main>
  );
}
