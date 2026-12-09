# Treinos e Atividades com Health Connect — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dona registra no Bloomy as atividades do relógio (lidas do Health Connect no APK), elas contam como treino do dia, e a tela Treino ganha as abas Treinos e Atividades, com números da semana no celular e no tablet.

**Architecture:** O app lê o Health Connect no aparelho (`lib/native-health.ts`, plugin por `import()`), a dona marca o que fez e o client envia para `/api/activities`. O servidor guarda em `activity` (Drizzle), liga à sessão do Bloomy sobreposta, e um único `movedOn`/`movementDays` em `server/activity/service.ts` passa a ser a fonte de "dia com movimento" para a Hoje, a semana, o streak e o lembrete. A tela Treino troca o `Screen` por uma capa com abas; a aba Atividades navega por semana com o payload `ActivityWeek`.

**Tech Stack:** `@capgo/capacitor-health` v8, Capacitor 8, Next.js 16, Drizzle + libsql, `bun test`, Tailwind 4, Phosphor.

**Spec:** seção "Design aprovado" abaixo (issue #37). Mockups: `docs/Treino (mockup).html` (celular) e `docs/Treino tablet (mockup).html` (tablet deitado e em pé). O mockup é a referência visual de cada tela; o texto do mockup é a copy.

## Global Constraints

- Nunca commitar. Cada task termina parada, com as mudanças não commitadas, para a dona revisar.
- Dependência nova entra no `workspaces.catalog` do `package.json` raiz e é referenciada como `"catalog:"`.
- Migration sempre via `bun db:generate`; testar com `DATABASE_URL=file:<scratchpad>/x.db DATABASE_AUTH_TOKEN=local bun run --cwd packages/db db:migrate`. O `apps/web/.env` aponta para PRODUÇÃO: nunca rodar migrate, dev server ou seed com ele puro. Migration em produção só quando a dona pedir, antes do deploy do código que lê `activity`.
- Dev server local: `/dev-up 3001` com `DATABASE_URL=file:… DATABASE_AUTH_TOKEN=local BETTER_AUTH_URL=http://localhost:3001 CORS_ORIGIN=http://localhost:3001`.
- Antes de escrever código Next, ler o guia relevante em `apps/web/node_modules/next/dist/docs/`. API do plugin: `find-docs` ou o README de `@capgo/capacitor-health@8`, nunca `node_modules`.
- `apps/web/CLAUDE.md`: `page.tsx` só renderiza, lógica em `hooks/`; serviço em `server/<domínio>/service.ts` com `db: Db` e `import "server-only"`; rota fina (zod → `requireUserId` → serviço); código EN, UI PT; tamanho de texto só da escala nomeada do Tailwind.
- `DESIGN.md`: rosa = Treinos, lilás = Atividades (exceção aprovada pela dona); "Variação" em tinta neutra, seta dá a direção; ícones Phosphor Fill; nada de borda ou faixa lateral colorida para destacar.
- No navegador nenhum plugin é chamado: todo caminho do Health Connect passa por `healthAvailable()` (`isNativeApp()` + plugin registrado).
- Dia de sessão e de atividade = `dayFor(fim)` (ADR-0002, decisão 2).
- Testes com nome em PT, no estilo de `server/workout/service.test.ts`. Antes de reportar cada task: `bun check-types` (raiz) e `bun test` em `apps/web` passando; UI conferida no `/dev-up` contra o mockup.
- Passos marcados **[dona]** dependem do aparelho: o implementador para e pede.

## Review Focus

1. A mesma atividade enviada duas vezes (toque duplo em "Registrar", ou a gaveta aberta em dois aparelhos) → uma linha só, a segunda chamada responde sem erro. Teste na Task 2.
2. Sessão que já recebeu uma atividade e um segundo POST tentando ligar outra (ou `linkSessionId` de outra pessoa, ou de sessão aberta) → a segunda é gravada solta, nunca ligada. Teste na Task 2.
3. Sessão que começa às 23h40 e termina às 00h30 → conta na quarta (dia do fim) na Hoje, na meta, no streak e no lembrete, e não conta na terça. Teste na Task 3.
4. Atividade do Health Connect sem `totalEnergyBurned` e sem amostras de calorias → kcal `null`, a linha mostra só a duração, e os totais somam zero para ela (sem `NaN`). Teste na Task 1 e na Task 2.
5. Semana de 30 nov – 6 dez navegada a partir de quarta, 9 dez → comparação contra 23 – 29 nov inteira; na semana atual, contra seg–qua da semana passada. Teste na Task 2.

---

## Design aprovado

Aprovado pela dona em 09/12/2026. Etapa 2 de 3 do plano do APK (`2026-12-08-apk-android-capacitor.md`). Aqui ela também absorve o redesenho da tela de Treino, que era a etapa 3.

### Intenção

A dona faz exercício fora do Bloomy (CrossFit, caminhada, corrida), registrado só no relógio. Ela quer que essas atividades contem como treino do dia, e quer ver as calorias, o tempo e o tipo de cada uma. A importação é **manual**: ela abre "Registrar atividade", vê o que o Health Connect trouxe dos últimos 7 dias e marca o que fez. Ela gosta do registro de musculação do Bloomy (séries e cargas) e quer mantê-lo como o registro principal. O que falta nele são as calorias e a frequência cardíaca do relógio.

### Metas

- A tela Treino passa a ter duas abas: **Treinos** (treinos salvos, para iniciar) e **Atividades** (tudo que foi feito: sessões do Bloomy e atividades do Health Connect).
- Uma atividade registrada conta como treino do dia: Hoje, progresso da semana, meta semanal, streak e lembrete de treino.
- Uma atividade do relógio no mesmo horário de uma sessão do Bloomy entra na sessão (kcal e FC) e não vira outra linha.
- Atividades navegáveis por semana, com kcal, tempo, tipo e comparação com a semana anterior.
- No tablet, mais números da semana (calorias por dia, o que mais praticou).

### Não-metas

- Sincronizar sozinho ou em segundo plano. A importação é sempre manual.
- Escrever no Health Connect.
- iOS/HealthKit, sono, calorias do dia fora dos treinos, saldo com as refeições (#38).
- Play Store.

### Anti-metas

- O mesmo treino contar duas vezes (registro repetido, ou sessão do Bloomy + relógio somando kcal/tempo em dobro).
- Quebrar o web/PWA. No navegador não existe Health Connect.
- Tom de cobrança ou julgamento: comparação em tinta neutra (regra de "Variação" do `CONTEXT.md`), semana vazia sem culpa, nada de "dashboard de PRs" (`DESIGN.md`).

### Restrições

- O Health Connect só existe no aparelho. O app lê pelo plugin e envia ao servidor o que a dona marcou. Plugin nativo novo exige APK novo.
- Plugin escolhido: `@capgo/capacitor-health` v8 (Capacitor 8, mesmo fornecedor do login nativo). Pelo README: `queryWorkouts()` devolve por sessão `workoutType`, `startDate`, `endDate`, `duration`, `totalEnergyBurned` ("se disponível"), `totalDistance`, `sourceName`, `sourceId` e `platformId` (id do registro no Health Connect). FC e passos vêm de `readSamples`/`queryAggregated` na janela da sessão. A leitura padrão do Health Connect cobre ~30 dias, e os 7 dias que precisamos cabem nela. O README exige uma política de privacidade exibida no diálogo de permissão (ver decisão 20). **Não verificado em aparelho:** se `totalEnergyBurned` vem preenchido para as sessões do Samsung Health.
- Não existe tipo "CrossFit": o relógio deve gravar `crossTraining`, `highIntensityIntervalTraining` ou parecido. O nome exibido vem de um mapa tipo → rótulo PT.
- Arquitetura do repo: REST fino + serviço em `server/<domínio>/service.ts` (ADR-0001); dia no fuso BR (ADR-0002); telas sem lógica no `.tsx`; migrations sempre via `db:generate`.

### Abordagens

- **A (escolhida pela dona): tabela nova `activity`.** Guarda o que veio do Health Connect. Pode apontar para uma `workout_session` quando foi "registrada junto". Hoje, semana, meta, streak e lembrete leem as duas fontes. As sessões do Bloomy não mudam.
- **B (rejeitada): sessão sem treino.** `workout_session.workoutId` opcional e sessão "externa". Mexe no núcleo das sessões (séries, treino esquecido, aplicar ajustes) e espalha casos especiais.
- **C (rejeitada): tudo vira atividade.** Cada sessão do Bloomy também grava em `activity`. Duplica dados e pede migrar o histórico.

### Decisões

**Dados**

1. Tabela `activity`: dona (`userId`, cascade), `hcId` (o `platformId`; único por pessoa), tipo (o `workoutType` cru), início, fim, kcal, FC média, FC máxima, amostras de FC reduzidas para a curva, distância, passos, app de origem (`sourceName`), `workoutSessionId` (FK opcional, `set null`) e `createdAt`. Excluir a conta apaga tudo (cascade).
2. O dia de uma atividade é o dia do **fim** no fuso BR, a regra do `completedSessionOn`. *(Decisão do Claude.)* Essa regra passa a valer também para as sessões em toda conta de "dia com movimento". Hoje o `workoutSummary` (`server/workout/service.ts`) e o `loadWorkout` (`doneToday` em `server/reminders/dispatch.ts`) usam `workoutSession.day`, que é o dia do início. Com a mudança, uma sessão que atravessa a meia-noite conta no dia seguinte também no streak, na meta e no lembrete, como já acontece na Hoje.
3. Atividade ligada a uma sessão (`workoutSessionId` preenchido) não aparece sozinha na lista e não conta à parte. A sessão mostra as kcal e a FC dela. A ligação é 1:1 (`workoutSessionId` único). Não existe exclusão de sessão no app. O `set null` da FK é só proteção.

**Contagem ("dia com movimento")**

4. Um dia conta como treino feito se tem sessão do Bloomy concluída **ou** atividade registrada. Isso vale para:
   - o card de Treino da Hoje (`server/today/rotation.ts`): estado "feito" com o nome da atividade quando não há sessão;
   - o progresso da semana (`server/today/week.ts`);
   - `workoutSummary`/`summarizeWorkouts` (contagem da meta semanal, dias da semana, streak; `SessaoFim` herda);
   - o lembrete de treino (`doneToday` em `server/reminders/dispatch.ts`).
5. O streak conta dias seguidos com qualquer movimento. O foguinho só aparece com 2 ou mais dias.

**Totais da semana**

6. kcal = soma das kcal das atividades da semana, ligadas ou não. Sessão sem atividade ligada não tem kcal.
7. Tempo = soma das durações: sessão = `completedAt - startedAt`; atividade solta = fim − início. Atividade ligada não soma tempo (já está na sessão).
8. "Mais praticado" = contagem por rótulo de tipo. Sessões do Bloomy contam como "Musculação".
9. Comparação: na semana atual, com a semana passada **até o mesmo dia da semana**; em semanas passadas, semana inteira contra a anterior. Exibida como "↑ 286 a mais" ou "↓ … a menos", em tinta neutra.

**Registrar atividade (só no app)**

10. "Registrar atividade" abre a gaveta (`BottomSheet`) com as sessões do Health Connect dos últimos 7 dias, agrupadas por dia: tipo, horário, duração, kcal e FC.
    - **Já registrada** (`hcId` existe): item apagado com o selo "Já registrada".
    - **Sobreposta a uma sessão concluída do Bloomy:** linha "↳ Registrar junto ao treino do Bloomy". Ao salvar, a atividade é ligada a essa sessão. *(Regras abaixo: decisão do Claude.)*
      - Só conta como sobreposição quando o cruzamento cobre ao menos metade da duração da atividade. Uma caminhada de 2h que encosta 10 min numa sessão não é ligada.
      - Sessão que já tem atividade ligada não recebe outra. Se duas atividades disputam a mesma sessão, fica com a de maior cruzamento, e a outra é registrada solta.
      - A linha "↳ …" é um interruptor, ligado por padrão. Desligar registra a atividade solta.
    - **Atividades do Health Connect sobrepostas entre si** (a mesma corrida gravada por dois apps), ou sobrepostas a uma atividade solta já registrada, com cruzamento de ao menos metade da menor: a linha mostra "Mesmo horário de <tipo>". Marcar uma desabilita a outra, para as kcal e o tempo não somarem em dobro. *(Decisão do Claude.)*
    - Seleção múltipla. Botão "Registrar N atividade(s)".
11. Primeira vez: o app pede leitura de `workouts`, `calories`, `heartRate`, `distance`, `steps`.
    - Health Connect indisponível: aviso com o link da Play Store.
    - Permissão negada: texto com botão para abrir as configurações do Health Connect.
12. No navegador, "Registrar atividade" não aparece. A aba Atividades mostra o que já foi registrado. O app carrega o web remoto (`server.url`), então a condição é `isNativeApp()` **e** o plugin de saúde disponível. Um APK antigo, sem o plugin, também esconde o botão em vez de quebrar.

**Telas (celular, `docs/Treino (mockup).html`)**

13. Capa colorida com as abas num cartão flutuante na borda.
    - **Treinos** (rosa): data, título "Treinos", foguinho, os 7 dias em círculos; abaixo, "Seus treinos" como hoje. O `ResumoTreinoCard` sai, porque a capa o substitui. "3 de 4 dias" fica no cartão da aba.
    - **Atividades** (lilás): sem título. O cabeçalho é a semana ("7 – 13 dez" / "Esta semana") com setas ‹ ›; dias em círculos lilás (cheio = dia com movimento); kcal e tempo da semana.
14. Atividades, semana a semana (seg–dom):
    - **Setas:** › apagada na semana atual; ‹ apagada na semana do primeiro registro.
    - **Escolher semana:** tocar no nome da semana abre a gaveta com as semanas recentes e uma barra de kcal.
    - **Fora da semana atual:** aparece "Voltar para esta semana".
    - **"Registrar atividade":** só na semana atual.
    - **Semana vazia:** cartão tracejado "Semana de descanso".
    - **Lista:** por dia, mais recente primeiro, com o ícone do tipo (sem ícone de relógio), título, "duração · kcal" (ou "· N séries") e horário.
15. Tocar numa linha abre o detalhe na gaveta.
    - **Atividade:** duração, kcal, FC média e máxima, curva de FC, distância/passos/ritmo quando houver, "Registrada pelo <app>" e "Remover atividade". Remover apaga só no Bloomy, e ela pode ser registrada de novo.
    - **Sessão do Bloomy:** duração, séries feitas e exercícios (séries × reps · carga). Se tiver atividade ligada, também kcal e FC, com "desfazer" (solta a atividade).
16. Ícones por tipo (Phosphor Fill, rosa do treino). Rótulo e ícone vêm de um mapa `workoutType` → (rótulo PT, ícone). Tipo desconhecido vira "Atividade" com `sneaker-move`.

**Tablet (`docs/Treino tablet (mockup).html`, cabeçalho H-b)**

17. A capa vira uma faixa baixa: à esquerda o título (Treinos) ou a semana com setas (Atividades), com os dias embaixo; à direita as duas abas dentro da faixa.
18. **Deitado:**
    - Treinos = 3 colunas: lista | prévia com GIFs e "Iniciar treino" | "Últimas sessões" (as de hoje).
    - Atividades = 3 colunas: lista | detalhe ao lado (abre na mais recente; tocar troca) | "Sua semana" (kcal e tempo com comparação), "Calorias por dia" (barras desta semana × semana passada) e "O que você mais praticou".
19. **Em pé:**
    - Treinos = 2 colunas: lista + últimas sessões | prévia.
    - Atividades = faixa com duas caixas ("Sua semana" com mais praticado; "Calorias por dia") + 2 colunas: lista | detalhe.

**Privacidade**

20. Política de privacidade (exigida pelo diálogo de permissão do Health Connect): página pública `/privacidade` no web, aberta sem login, apontada no APK pela URL que o plugin aceita. O Claude rascunha o texto e a dona revisa antes do deploy. O tom segue o `CyclePrivacyCard`: o que é lido do Health Connect, que fica só na conta dela, que nada é usado para anúncio e como apagar.
21. Em Perfil, seção Treino: "Atividades do Health Connect" com "Apagar atividades importadas" (gaveta de confirmação, no padrão de `ApagarCicloSheet`). Apaga só no Bloomy. A permissão se tira nas configurações do Android.

### Pronto quando

- **No S23, com o APK novo:**
  - registrar uma atividade real do relógio: ela aparece em Atividades com kcal e duração, a Hoje marca o treino como feito e o streak conta;
  - registrar de novo: ela aparece como "Já registrada";
  - musculação do relógio no horário de uma sessão do Bloomy: entra na sessão, sem linha nova;
  - "desfazer" solta;
  - "Remover" e "Apagar atividades importadas" funcionam.
- **No navegador:** a aba Atividades lista o que foi registrado e não mostra "Registrar atividade". O resto da tela Treino segue funcionando. `/privacidade` abre sem login.
- **No Tab S10 Lite:** deitado e em pé conferidos com o mockup.
- **Verificações:** `bun check-types` e testes passando.

### Deixado ao construtor

- Formato das rotas e dos tipos em `lib/api-types.ts`, desde que siga a ADR-0001.
- Quantas amostras de FC guardar para a curva.
- Rótulos PT e ícones do mapa de tipos.
- Se a aba ativa e a semana ficam na URL.
- Como calcular kcal quando `totalEnergyBurned` não vier: somar `calories` na janela da sessão.

---

## Mapa de arquivos

Caminhos do web relativos a `apps/web/src/`.

| Arquivo | Responsabilidade |
| --- | --- |
| `package.json` (raiz), `apps/mobile/package.json`, `apps/web/package.json` | `@capgo/capacitor-health` no catálogo e nos dois apps |
| `apps/mobile/android/app/src/main/AndroidManifest.xml`, `res/values/strings.xml` | `READ_EXERCISE` (o plugin não declara) e URL da política |
| `lib/native-health.ts` (+ `.test.ts`) | Única porta para o plugin: disponibilidade, permissão, leitura dos últimos 7 dias normalizada em `HealthActivityInput` |
| `lib/activity-types.ts` (+ `.test.ts`) | `workoutType` → rótulo PT e chave de ícone; client-safe (o servidor usa na Hoje) |
| `lib/activity-overlap.ts` (+ `.test.ts`) | Regras puras de sobreposição (ligar à sessão, conflito entre atividades); usadas pela gaveta e revalidadas pelo servidor |
| `lib/api-types.ts` | Tipos `HealthActivityInput`, `ActivityRegistration`, `ActivityItem`, `ActivityWeek`, `ActivityDetail`, `ActivityMatchContext`, `SessionWithActivity` |
| `app/privacidade/page.tsx` | Política de privacidade pública, fora do `(app)` |
| `packages/db/src/schema/activity.ts` (+ `index.ts`, migration) | Tabela `activity` |
| `server/activity/service.ts` (+ `.test.ts`) | Registro, semana, detalhe, remover/desfazer/apagar, `movedOn`, `movementDays` |
| `app/api/activities/**`, `app/api/sessions/[id]/route.ts` | Rotas finas |
| `server/workout/service.ts`, `server/workout/session.ts`, `server/today/{service,week}.ts`, `server/reminders/dispatch.ts` | Passam a contar "dia com movimento" pelo `server/activity` |
| `app/(app)/treino/page.tsx`, `hooks/useTreinoPage.ts` | Abas, capa/faixa, layout por `ByLayout` |
| `app/(app)/treino/hooks/{atividades.ts,useAtividades.ts,useRegistrarAtividade.ts}` (+ `atividades.test.ts`) | Navegação por semana, formatação pura, fluxo de registro |
| `app/(app)/treino/components/{CapaTreino,FaixaTreino,AtividadesSemana,AtividadeIcone,AtividadeDetalhe,DetalheAtividadeSheet,EscolherSemanaSheet,RegistrarAtividadeSheet,SuaSemana,CaloriasPorDia}.tsx` | Telas do mockup. `ResumoTreinoCard.tsx` sai |
| `app/(app)/perfil/components/{TreinoSection,ApagarAtividadesSheet}.tsx`, `perfil/hooks/usePerfil.ts`, `perfil/page.tsx` | "Apagar atividades importadas" |

## Contratos compartilhados

Definidos na task que os cria; as outras só consomem.

```ts
// lib/api-types.ts (Task 1 cria HealthActivityInput; Task 2 o resto)
export type HealthActivityInput = {
  hcId: string; // platformId do Health Connect
  type: string; // workoutType cru
  startedAt: string; endedAt: string; // ISO
  kcal: number | null; hrAvg: number | null; hrMax: number | null;
  hrSamples: number[]; // bpm, no máximo 60 pontos
  distanceM: number | null; steps: number | null; source: string | null;
};
export type ActivityRegistration = HealthActivityInput & { linkSessionId: string | null };
export type ActivityItem =
  | { kind: "session"; id: string; day: string; name: string; startedAt: string; endedAt: string;
      setsDone: number; kcal: number | null; linkedActivityId: string | null }
  | { kind: "imported"; id: string; day: string; type: string; startedAt: string; endedAt: string;
      kcal: number | null; source: string | null };
export type ActivityWeek = {
  start: string; // segunda, YYYY-MM-DD
  days: boolean[]; // 7 (seg..dom): dia com movimento
  totals: { kcal: number; minutes: number };
  previous: { kcal: number; minutes: number }; // decisão 9
  kcalByDay: number[]; prevKcalByDay: number[]; // 7 cada; anterior = semana inteira
  items: ActivityItem[]; // mais recente primeiro
  firstWeek: string | null; // segunda da semana do primeiro registro
};
export type ActivityDetail = HealthActivityInput & { id: string; day: string; linkedSessionId: string | null };
export type ActivityMatchContext = {
  sessions: { id: string; name: string; startedAt: string; endedAt: string; linked: boolean }[];
  imported: { hcId: string; type: string; startedAt: string; endedAt: string; linked: boolean }[];
};
export type SessionWithActivity = SessionDetail & { name: string; activity: ActivityDetail | null };
```

---

### Task 1: Plugin, leitura no aparelho e política de privacidade

**Files:**
- Modify: `package.json` (catálogo), `apps/mobile/package.json`, `apps/web/package.json`, `apps/mobile/android/app/src/main/AndroidManifest.xml`, `apps/mobile/android/app/src/main/res/values/strings.xml`, `apps/web/src/lib/api-types.ts`
- Create: `apps/web/src/lib/native-health.ts`, `lib/native-health.test.ts`, `lib/activity-types.ts`, `lib/activity-types.test.ts`, `app/privacidade/page.tsx`

**Interfaces:**
- Produces: `HealthActivityInput` (acima); em `lib/native-health.ts`: `healthAvailable(): Promise<"ok" | "not-installed" | "unsupported">` (`"unsupported"` = navegador ou APK sem o plugin; nunca lança), `ensureHealthAccess(): Promise<"granted" | "denied">`, `readRecentActivities(now?: Date): Promise<HealthActivityInput[]>` (últimos 7 dias, mais recente primeiro), `openHealthSettings(): Promise<void>`, e as puras `toHealthActivityInput(w: Workout, hr: number[], kcalFromSamples: number | null): HealthActivityInput` e `reduceSamples(values: number[], max: number): number[]`; em `lib/activity-types.ts`: `activityKind(type: string): { label: string; icon: ActivityIconKey }` e `type ActivityIconKey = "lightning" | "run" | "walk" | "barbell" | "bike" | "swim" | "generic"`.

- [x] **Step 1: Testes puros que falham** em `lib/native-health.test.ts` e `lib/activity-types.test.ts`:
  - `toHealthActivityInput` com `totalEnergyBurned: 486.4` → `kcal: 486`; sem `totalEnergyBurned` e `kcalFromSamples: 310.2` → `310`; sem os dois → `null`. `hrAvg`/`hrMax` arredondados da lista; lista vazia → ambos `null`, `hrSamples: []`.
  - `reduceSamples` de 600 valores com `max` 60 → 60 valores, primeiro e último preservados; 10 valores → os mesmos 10.
  - `activityKind("crossTraining")` → `{ label: "CrossFit", icon: "lightning" }`; `"running"` → Corrida/run; `"walking"` → Caminhada/walk; `"strengthTraining"` e `"weightlifting"` → Musculação/barbell; `"cycling"` → Bicicleta/bike; `"xyz"` → `{ label: "Atividade", icon: "generic" }`.
- [x] **Step 2:** `bun test lib/native-health lib/activity-types` (em `apps/web`) → FAIL (módulos não existem).
- [x] **Step 3: Implementar.** Plugin por `import("@capgo/capacitor-health")`, no padrão de `lib/native-push.ts`. Permissões de leitura: `workouts`, `calories`, `heartRate`, `distance`, `steps`. `readRecentActivities`: `queryWorkouts` de 7 dias; para cada sessão, `readSamples('heartRate')` na janela e, quando `totalEnergyBurned` vier vazio, `queryAggregated('calories', sum)` na janela; passos por `queryAggregated('steps', sum)`. Manifest: `android.permission.health.READ_EXERCISE` (o README lista só os tipos básicos no manifest do plugin; se o merged manifest já tiver, não duplicar). `strings.xml`: `health_connect_privacy_policy_url` = `https://<domínio de produção>/privacidade` (mesmo host do `CAP_SERVER_URL`). `/privacidade`: página estática no tom do `CyclePrivacyCard` (o que é lido, fica só na conta dela, nada de anúncio, como apagar em Perfil e como revogar no Android).
- [x] **Step 4:** `bun test` e `bun check-types` → PASS. `cd apps/mobile && bun run sync` sem erro; o merged manifest (`android/app/build/intermediates/merged_manifests/`) tem `READ_EXERCISE`.
- [x] **Step 5 [dona]: Política.** Mostrar o rascunho de `/privacidade` à dona; ela aprova o texto.
- [ ] **Step 6 [dona]: Leitura real no S23.** `bun run --cwd apps/mobile apk:debug`, instalar, abrir o Bloomy e, em `chrome://inspect` (WebView do app), rodar `await Capacitor.Plugins.Health.requestAuthorization({ read: ['workouts','calories','heartRate','distance','steps'] })` e `await Capacitor.Plugins.Health.queryWorkouts({ startDate: new Date(Date.now()-7*864e5).toISOString(), endDate: new Date().toISOString() })`. Anotar neste plano, abaixo desta task: o `workoutType` que o CrossFit do relógio grava (ajustar `activityKind` se não for `crossTraining`), se `totalEnergyBurned` veio preenchido e o `sourceName`. A permissão abre sem a política publicada? Se não abrir, a dona faz o deploy de `/privacidade` antes.

**Status (09/12):** Steps 1–4 feitos, sem commit. Desvios: plugin `^8.14.1` (a 9.x exige Capacitor 9); `READ_EXERCISE` já vem no manifest do plugin, então o do app não mudou; `minSdkVersion` 24 → 26 em `android/variables.gradle` (o plugin exige 26); `toHealthActivityInput` ganhou o 4º parâmetro opcional `steps`; sem `platformId`, `hcId` = `<sourceId ou sourceName>:<startDate>`; `ensureHealthAccess` exige só `workouts`. Texto de `/privacidade` aprovado pela dona em 09/12. Pendente: Step 6 **[dona]**.

### Task 2: Tabela `activity`, registro e semana na API

**Files:**
- Create: `packages/db/src/schema/activity.ts`, migration gerada, `apps/web/src/lib/activity-overlap.ts` (+ `.test.ts`), `server/activity/service.ts` (+ `.test.ts`), `app/api/activities/route.ts`, `app/api/activities/recent/route.ts`, `app/api/activities/weeks/route.ts`, `app/api/activities/[id]/route.ts`, `app/api/activities/[id]/link/route.ts`, `app/api/sessions/[id]/route.ts`
- Modify: `packages/db/src/schema/index.ts`, `lib/api-types.ts`, `server/workout/session.ts` (exporta `getSessionDetail`)

**Interfaces:**
- Consumes: `HealthActivityInput`, `activityKind` (Task 1).
- Produces:
  - Tabela `activity` (decisão 1): `id`, `userId` (cascade), `hcId`, `type`, `day` (`dayFor(endedAt)`), `startedAt`, `endedAt`, `kcal` (int null), `hrAvg`, `hrMax` (int null), `hrSamples` (json `number[]`), `distanceM` (real null), `steps` (int null), `source` (text null), `workoutSessionId` (FK `set null`, **unique**), `createdAt`. Índices: unique `(userId, hcId)`, `(userId, day)`.
  - `lib/activity-overlap.ts`: `type Interval = { start: number; end: number }` (ms); `overlapMs(a: Interval, b: Interval): number`; `annotateCandidates(candidates: { hcId: string; type: string; startedAt: string; endedAt: string }[], ctx: ActivityMatchContext): CandidateState[]` com `CandidateState = { hcId: string; registered: boolean; linkSessionId: string | null; linkSessionName: string | null; conflictsWith: { hcId: string; type: string }[] }`.
  - `server/activity/service.ts`: `registerActivities(db, userId, items: ActivityRegistration[]): Promise<{ created: number }>`, `activityMatchContext(db, userId, now?): Promise<ActivityMatchContext>` (últimos 8 dias), `activityWeek(db, userId, start: string, now?): Promise<ActivityWeek>`, `activityWeeks(db, userId, now?): Promise<{ start: string; kcal: number }[]>` (até 8 semanas, da atual para trás, parando em `firstWeek`), `getActivity(db, userId, id): Promise<ActivityDetail | null>`, `removeActivity(db, userId, id): Promise<boolean>`, `unlinkActivity(db, userId, id): Promise<boolean>`, `sessionWithActivity(db, userId, sessionId): Promise<SessionWithActivity | null>` (só sessão concluída).
  - Rotas: `GET /api/activities?week=YYYY-MM-DD` (default: segunda de hoje; data que não é segunda → 422) → `ActivityWeek`; `POST /api/activities` `{ activities: ActivityRegistration[] }` (1–50) → 201 `{ created }`; `GET /api/activities/recent` → `ActivityMatchContext`; `GET /api/activities/weeks` → `{ weeks }`; `GET`/`DELETE /api/activities/[id]` → `ActivityDetail` / 204 (404 se não for dela); `DELETE /api/activities/[id]/link` → 204; `GET /api/sessions/[id]` → `SessionWithActivity`.

- [x] **Step 1: Testes puros que falham** em `lib/activity-overlap.test.ts` (horários em 09/12/2026, fuso BR):
  - atividade 18:00–19:00 e sessão concluída 18:10–19:05 → `linkSessionId` = a sessão, `linkSessionName` = nome dela;
  - caminhada 16:00–18:00 e sessão 17:50–18:30 (cruza 10 min < 50% de 2h) → `linkSessionId: null`;
  - duas atividades 18:00–19:00 e 18:20–18:40 contra a mesma sessão 18:00–19:00 → só a de maior cruzamento recebe o link;
  - sessão com `linked: true` → ninguém recebe o link;
  - duas candidatas 07:00–07:40 e 07:02–07:41 → cada uma tem a outra em `conflictsWith`; 07:00–07:40 e 07:35–08:30 → sem conflito;
  - candidata cujo `hcId` está em `ctx.imported` → `registered: true`; candidata que cruza ≥ 50% uma importada solta já registrada → conflito com ela.
- [x] **Step 2: Testes de serviço que falham** em `server/activity/service.test.ts` (com `createTestDb`):
  - `registerActivities` com o mesmo `hcId` duas vezes (chamadas separadas) → 1 linha, segunda devolve `{ created: 0 }`.
  - `linkSessionId` de sessão de outra pessoa, de sessão aberta, de sessão que já tem atividade, ou sem cruzamento ≥ 50% → gravada com `workoutSessionId: null`.
  - `activityWeek("2026-12-07", now = 09/12 12:00)`: sessão concluída 08/12 (sets feitos 20) com atividade ligada de 310 kcal, CrossFit solto 09/12 com 486 kcal, atividade sem kcal 09/12 → `items` em ordem decrescente, a sessão com `kcal: 310` e `linkedActivityId`, a ligada não aparece sozinha; `totals.kcal` = 796; `minutes` não soma a ligada; `days` = `[false,true,true,false,false,false,false]`.
  - comparação: na semana atual (`now` quarta 09/12), `previous` soma só seg 30/11–qua 02/12; com `start = "2026-11-30"`, `previous` = 23–29/11 inteira.
  - sessão 08/12 23:40 → 09/12 00:30 aparece no dia `2026-12-09`.
  - `parseWeekStart(value: string | null, now): string | null` (exportada do serviço, usada pela rota): `null` → `"2026-12-07"`; `"2026-11-30"` → `"2026-11-30"`; `"2026-12-08"` (terça) ou data inválida → `null` (a rota responde 422).
  - `unlinkActivity` → a atividade volta a aparecer sozinha na semana; `removeActivity` de outra pessoa → `false`.
- [x] **Step 3:** `bun test lib/activity-overlap server/activity` → FAIL.
- [x] **Step 4: Implementar** schema + `bun db:generate` (migration testada no banco do scratchpad, Global Constraints), `lib/activity-overlap.ts`, serviço e rotas. `registerActivities` revalida o link com `annotateCandidates` contra `activityMatchContext` e grava com `onConflictDoNothing` em `(userId, hcId)`. Sessão concluída → `endedAt = completedAt`, dia = `dayFor(completedAt)` (filtro por `workoutSession.day` em `[véspera, …]` como em `completedSessionOn`). `getSessionDetail(db, userId, sessionId)` exportado de `session.ts` reaproveita `buildSessionDetail`.
- [x] **Step 5:** `bun test` e `bun check-types` → PASS. Com o dev server local (`DEV_USER_EMAIL`), `curl -X POST localhost:3001/api/activities` com uma atividade de exemplo e `curl localhost:3001/api/activities` devolvem o `ActivityWeek` esperado.

**Status (09/12):** feito, sem commit. Migration `0034_amused_sphinx.sql` testada só no banco local. Desvios: o POST revalida o link contra as sessões do intervalo dos próprios itens; registro concorrente que perde a sessão (unique) é regravado solto.

### Task 3: Atividade conta como treino do dia

**Files:**
- Modify: `server/activity/service.ts` (+ test), `server/workout/service.ts` (`workoutSummary`), `server/today/service.ts`, `server/today/rotation.ts`, `server/today/week.ts`, `server/reminders/dispatch.ts` (`loadWorkout`), testes existentes de cada um

**Interfaces:**
- Consumes: tabela `activity`, `activityKind` (Tasks 1–2).
- Produces: `movedOn(db, userId, day): Promise<{ name: string } | null>` (sessão concluída nesse dia → nome do treino; senão atividade solta → `activityKind(type).label`); `movementDays(db, userId): Promise<string[]>` (dias de sessões concluídas por `dayFor(completedAt)` + atividades soltas). `workoutCard({ completed })` passa a receber `{ name: string } | null`.

- [x] **Step 1: Testes que falham:**
  - `movedOn`: só CrossFit solto em 09/12 → `{ name: "CrossFit" }`; sessão e atividade no mesmo dia → nome do treino; atividade ligada a uma sessão de outro dia não marca o próprio dia.
  - `workoutSummary` com uma sessão 08/12 23:40 → 09/12 00:30 e CrossFit solto em 07/12, `now` = 09/12 → `weekDays` = `[true,false,true,false,false,false,false]`, `weekCount` 2, `streak` 1.
  - `streak`: atividades soltas em 07, 08 e 09/12 → 3.
  - `getToday` com só uma atividade solta hoje → `workout: { state: "done", name: "CrossFit" }`; `weekProgress` marca o dia como feito.
  - `dispatch`: atividade solta registrada hoje → o lembrete de treino não sai; sessão que começou ontem 23:40 e terminou hoje 00:30 → também não sai (seguir o teste de lembrete de treino que já existe em `dispatch.test.ts`).
- [x] **Step 2:** `bun test server/activity server/workout server/today server/reminders` → FAIL.
- [x] **Step 3: Implementar.** `workoutSummary` passa a usar `movementDays`; `getToday`, `weekProgress` e `loadWorkout` passam a usar `movedOn` no lugar de `completedSessionOn`/`workoutSession.day`. O `activeWorkoutId` da Hoje continua vindo de `getActiveSession`.
- [x] **Step 4:** `bun test` e `bun check-types` → PASS, inclusive os testes antigos de streak e de Hoje.

**Status (09/12):** feito, sem commit. Desvio: `loadWorkout` exportado de `dispatch.ts` para o teste (não havia teste de lembrete de treino a seguir).

### Task 4: Tela Treino com abas no celular (Treinos e Atividades)

**Files:**
- Create: `app/(app)/treino/components/{CapaTreino,AtividadesSemana,AtividadeIcone,AtividadeDetalhe,DetalheAtividadeSheet,EscolherSemanaSheet}.tsx`, `hooks/atividades.ts` (+ `atividades.test.ts`), `hooks/useAtividades.ts`
- Modify: `app/(app)/treino/page.tsx`, `hooks/useTreinoPage.ts`, `hooks/useTreinos.ts` (se a capa precisar do resumo recarregado)
- Delete: `components/ResumoTreinoCard.tsx`

**Interfaces:**
- Consumes: rotas e tipos da Task 2; `WorkoutSummary` com o streak da Task 3; `activityKind`.
- Produces: em `hooks/atividades.ts`: `weekLabel(start: string, today: string): { range: string; relative: string }`, `groupByDay(items: ActivityItem[], today: string): { day: string; label: string; items: ActivityItem[] }[]`, `variation(cur: number, prev: number, unit: "kcal" | "min"): { dir: "up" | "down" | "same"; text: string }`, `mostPracticed(items: ActivityItem[]): { label: string; count: number }[]`, `kcalOn(week: ActivityWeek, day: string): number`; `useAtividades(enabled: boolean)` com `{ week, loading, start, canPrev, canNext, prev(), next(), goTo(start), backToCurrent(), weeks, reload() }`; `AtividadeDetalhe` (conteúdo puro, recebe `ActivityDetail | SessionWithActivity`, `onRemove`, `onUnlink`) para a Task 6 reaproveitar.

- [x] **Step 1: Testes puros que falham** em `hooks/atividades.test.ts` (hoje = `2026-12-09`):
  - `weekLabel("2026-12-07")` → `{ range: "7 – 13 dez", relative: "Esta semana" }`; `"2026-11-30"` → `{ range: "30 nov – 6 dez", relative: "Semana passada" }`; `"2026-11-16"` → `relative: "Há 3 semanas"`.
  - `groupByDay`: rótulos "Hoje", "Ontem", "Seg, 7".
  - `variation(964, 678, "kcal")` → `{ dir: "up", text: "286 kcal a mais" }`; `variation(100, 160, "min")` → `{ dir: "down", text: "1h a menos" }`; iguais → `{ dir: "same", text: "igual à semana passada" }`.
  - `mostPracticed`: 2 sessões + 1 `strengthTraining` + 1 `crossTraining` → `[{ label: "Musculação", count: 3 }, { label: "CrossFit", count: 1 }]`.
- [x] **Step 2:** `bun test app/\(app\)/treino/hooks/atividades` → FAIL.
- [x] **Step 3: Implementar** as funções puras e `useAtividades` (busca `GET /api/activities?week=` e, ao abrir a gaveta, `GET /api/activities/weeks`).
- [x] **Step 4: Implementar a tela do celular** conforme `docs/Treino (mockup).html` (decisões 13–16):
  - `CapaTreino`: capa rosa (Treinos) ou lilás (Atividades), cartão de abas flutuante na borda com "Treinos · {weekCount} de {weekTarget} dias" e "Atividades · {kcal de hoje} kcal hoje"; Treinos com data, título, foguinho "{streak} dias seguidos" só com streak ≥ 2 e os 7 dias em círculos; Atividades com "‹ {range} ⌄ ›", `relative`, dias em círculos lilás, pílulas de kcal e tempo. O `Screen` (que exige `title`) sai desta tela: a página usa o mesmo container dele (`px-5.5 pt-6 pb-4`, `gap-4`) com a capa no topo.
  - Aba Treinos: "Seus treinos" como hoje, sem `ResumoTreinoCard`.
  - Aba Atividades: `AtividadesSemana` com a lista por dia, "Voltar para esta semana" fora da semana atual, o cartão tracejado "Semana de descanso" na semana vazia. O cartão "Registrar atividade" fica reservado para a Task 5 (não renderiza nesta task).
  - Toque numa linha → `DetalheAtividadeSheet` (busca `GET /api/activities/[id]` ou `GET /api/sessions/[id]`); "Remover atividade" (`DELETE`) e "desfazer" (`DELETE …/link`) recarregam a semana e o resumo.
  - Toque no nome da semana → `EscolherSemanaSheet`.
  - O voltar do Android fecha a gaveta aberta antes de sair (`useBackStack`, como a prévia).
- [x] **Step 5:** `bun test`, `bun check-types` e `node ~/.claude/tools/tailwind-canonico.mjs packages/ui/src/styles/globals.css --fix <arquivos tocados>` → sem erro.
- [x] **Step 6: Conferência visual** no `/dev-up 3001` (banco local, atividades criadas por `curl` como na Task 2), viewport do celular: as duas abas, as setas e seus limites, semana vazia, os dois detalhes e a gaveta de semanas, lado a lado com o mockup.

**Status (09/12):** feito, sem commit; conferido no `/dev-up` a 360px com banco local. Desvios: `BottomSheet` ganhou `subtitle`; `activityWeeks` devolve `count`; rótulo "Ontem" como no teste do plano (o mockup mostra "Ter, 8").

### Task 5: Gaveta "Registrar atividade" no app

**Files:**
- Create: `app/(app)/treino/components/RegistrarAtividadeSheet.tsx`, `hooks/useRegistrarAtividade.ts`
- Modify: `components/AtividadesSemana.tsx`, `hooks/useTreinoPage.ts`, `page.tsx`

**Interfaces:**
- Consumes: `healthAvailable`, `ensureHealthAccess`, `readRecentActivities`, `openHealthSettings` (Task 1); `annotateCandidates` e `GET /api/activities/recent`, `POST /api/activities` (Task 2); `useAtividades().reload` (Task 4).
- Produces: `useRegistrarAtividade(onSaved: () => void)` com `{ supported: boolean, open(), state: "idle" | "loading" | "not-installed" | "denied" | "empty" | "ready", candidates, selected, toggle(hcId), toggleLink(hcId), save(), saving }`.

- [x] **Step 1:** Implementar o hook: `supported` = `healthAvailable() !== "unsupported"` (o cartão "Registrar atividade" só renderiza com `supported` e na semana atual, decisão 12). `open()` → `healthAvailable` → `ensureHealthAccess` → `readRecentActivities` + `GET /api/activities/recent` → `annotateCandidates`. Seleção: candidata `registered` não seleciona; selecionar uma desabilita as de `conflictsWith`; `toggleLink` desliga o "junto ao treino" (grava `linkSessionId: null`). `save()` → `POST` com as selecionadas → fecha, `onSaved()` e toast.
- [x] **Step 2:** Implementar a gaveta conforme o mockup ("Registrar atividade" / "Do Health Connect"): agrupada por dia, linha com ícone, tipo, horário, duração, kcal e FC; "Já registrada" apagada; "↳ Registrar junto ao treino do Bloomy" como interruptor ligado; "Mesmo horário de {tipo}"; botão "Registrar 1 atividade" / "Registrar {n} atividades", desabilitado sem seleção. Estados sem lista: `not-installed` → "O Health Connect não está instalado" + "Abrir Play Store" (`https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata`); `denied` → "O Bloomy precisa ler seus exercícios no Health Connect" + "Abrir configurações" (`openHealthSettings`); `empty` → "Nenhuma atividade nos últimos 7 dias".
- [x] **Step 3:** `bun test`, `bun check-types`, tailwind-canonico → sem erro. No navegador (`/dev-up`), a aba Atividades não mostra o cartão.
- [ ] **Step 4 [dona]:** APK debug no S23: registrar o CrossFit da semana; ele aparece em Atividades, a Hoje marca o treino e o streak conta; reabrir a gaveta mostra "Já registrada"; uma musculação do relógio no horário de uma sessão do Bloomy entra na sessão e "desfazer" solta; negar a permissão mostra o estado `denied` e "Abrir configurações" leva ao Health Connect.

**Status (09/12):** feito, sem commit; cartão escondido no navegador conferido. A gaveta só aparece no app: step [dona] pendente no S23.

### Task 6: Tablet com a faixa H-b

**Files:**
- Create: `app/(app)/treino/components/{FaixaTreino,SuaSemana,CaloriasPorDia}.tsx`
- Modify: `app/(app)/treino/page.tsx`, `hooks/useTreinoPage.ts`

**Interfaces:**
- Consumes: `useAtividades`, `AtividadeDetalhe`, `variation`, `mostPracticed` (Task 4); `UltimasSessoes`, `PreviaPainel` (existentes).
- Produces: nada para tasks seguintes.

- [x] **Step 1:** Implementar conforme `docs/Treino tablet (mockup).html` (decisões 17–19): `FaixaTreino` (título ou semana com setas e dias à esquerda, abas dentro da faixa à direita) no lugar da capa quando `layout !== "phone"`. Na aba Atividades, o detalhe é coluna, não gaveta: abre na atividade mais recente da semana e troca com o toque; semana vazia mostra o cartão de descanso no lugar do detalhe.
  - Deitado: Treinos = lista | `PreviaPainel` | `UltimasSessoes`; Atividades = lista | detalhe | `SuaSemana` (kcal e tempo com `variation`, `CaloriasPorDia` com `kcalByDay` em rosa × `prevKcalByDay` em lilás claro, "O que você mais praticou").
  - Em pé: Treinos = (lista + `UltimasSessoes`) | `PreviaPainel`; Atividades = faixa com `SuaSemana` e `CaloriasPorDia` lado a lado + lista | detalhe.
- [x] **Step 2:** `bun check-types`, tailwind-canonico → sem erro.
- [x] **Step 3: Conferência visual** no `/dev-up` em 1280×800 e 800×1280 contra o mockup, nas duas abas, com semana cheia e vazia.
- [ ] **Step 4 [dona]:** conferir no Tab S10 Lite deitado e em pé.

**Status (09/12):** feito, sem commit; conferido no `/dev-up` deitado e em pé (em pé via iframe 800×1280). Step [dona] pendente no Tab S10 Lite.

### Task 7: Apagar atividades no Perfil e APK final

**Files:**
- Create: `app/(app)/perfil/components/ApagarAtividadesSheet.tsx`
- Modify: `server/activity/service.ts` (+ test), `app/api/activities/route.ts` (`DELETE`), `perfil/components/TreinoSection.tsx`, `perfil/hooks/usePerfil.ts`, `perfil/page.tsx`

**Interfaces:**
- Consumes: tabela `activity` (Task 2).
- Produces: `deleteImportedActivities(db, userId): Promise<void>`; `DELETE /api/activities` → 204.

- [x] **Step 1: Teste que falha:** `deleteImportedActivities` apaga só as da pessoa; uma sessão que tinha atividade ligada continua intacta, só sem kcal.
- [x] **Step 2:** `bun test server/activity` → FAIL. Implementar serviço e rota → PASS.
- [x] **Step 3:** UI no padrão de `ApagarCicloSheet`/`deleteCycle` do `usePerfil` (`PerfilSheet` ganha `"deleteActivities"`): card "Atividades do Health Connect" na `TreinoSection` com "Apagar atividades importadas"; a gaveta diz que apaga só no Bloomy, nada no Health Connect, e que a permissão se tira nas configurações do Android.
- [x] **Step 4:** `bun test`, `bun check-types`, tailwind-canonico → sem erro; conferência visual no `/dev-up` (apagar e ver a aba Atividades vazia).
- [ ] **Step 5 [dona]:** migration em produção e deploy (quando ela pedir), `bun run --cwd apps/mobile apk:release`, instalar no S23 e no Tab, e rodar o "Pronto quando" do design.

**Status (09/12):** feito, sem commit; conferido no `/dev-up`. Step [dona] pendente: migration em produção, deploy e APK release.

