# Refatoração tablet — Plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans, task a task. Passos com checkbox (`- [ ]`). **Nunca commitar**: a Larissa comita depois de revisar (CLAUDE.md do repo).

**Objetivo:** o Bloomy (`apps/web`) fica bom em tablet, em retrato e paisagem, com os componentes atuais no tamanho do celular reorganizados em colunas e o espaço que sobra ocupado por conteúdo novo.

**Arquitetura:** a moldura do app (`max-w-105`) libera a largura só nas seis abas e só no tablet (variante CSS `tablet:`). Cada aba escolhe a estrutura pelo hook `useLayout()` (`"phone" | "portrait" | "landscape"`), que renderiza um único arranjo de cada vez (sem duplicar componente escondido no DOM). Os dados novos saem de 3 endpoints novos e de helpers puros testados.

**Stack:** Next.js 16 App Router, React 19, Tailwind v4 (tokens em `packages/ui/src/styles/globals.css`), Drizzle/libsql, `bun test`.

**Mockups aprovados (locais, `.superpowers/` está no `.gitignore`):**
- Hoje: `.superpowers/brainstorm/503544-1796667189/content/hoje-tablet-v5.html` (opção D).
- Corpo, Mente, Treino, Ciclo, Saúde: `.superpowers/brainstorm/503544-1796667189/content/telas-tablet-v2.html` (com sugestões).

---

## Design aprovado

**Regras gerais (decisões da Larissa)**
- Nada estica para encher a tela: componentes no tamanho do celular; o espaço que sobra vira conteúdo.
- Reusar os componentes atuais sem mudar o visual, os textos nem os ícones deles. Ex.: carinhas de humor = `MoodFaceIcon` (nuvem de chuva → sol no "Ótimo").
- Menu (TabBar) embaixo também no tablet, ícones agrupados no centro (máx. 600px).
- Testar retrato e paisagem.

**Hoje** (mockup `hoje-tablet-v5.html`)
- Cabeçalho igual ao do celular (`SaudacaoHeader`).
- Retrato: "Sua semana" no topo; 2 colunas `[ProgressoDia, HumorCard, Hidratação, Iniciar um treino, ConsultaCard] | [Linha do dia, Mini-diário]`.
- Paisagem: 3 colunas `[ProgressoDia, HumorCard, ConsultaCard, Mini-diário] | [Linha do dia] | [Hidratação, Iniciar um treino, Sua semana (empilhada)]`.
- Linha do dia (novo): remédios, refeições e pílula por horário; registra direto (Tomar, Registrar, marcar); item "agora" destacado; atalhos "Registrar fora do horário". Treino não entra (o app não agenda horário de treino).
- Iniciar um treino: linhas iguais às da `TreinoList`, qualquer treino inicia pelo play; "Ver todos" leva à aba Treino.
- Mini-diário: o `DiarioCard` da Mente, igual.
- Saem do tablet: `RituaisGrid` e o card de Ciclo.
- **Celular:** "Sua semana" entra na Hoje do celular também.

**Corpo:** retrato `ResumoCard` em cima + `[HidratacaoSection, RemediosSection, Água na semana] | [RefeicoesSection]`; paisagem `[ResumoCard, HidratacaoSection] | [RefeicoesSection] | [RemediosSection, Água na semana]`.

**Mente:** retrato `[MoodCard, AnxietyCard, DiarioCard, SemanaCard, Humor do mês] | [RegistrosList, Ansiedade na semana]`; paisagem `[MoodCard, AnxietyCard, Ansiedade na semana] | [DiarioCard, SemanaCard] | [RegistrosList, Humor do mês]`.

**Treino:** retrato `ResumoTreinoCard` em cima + `[Seus treinos (selecionado com bg-pink-tint), Últimas sessões] | [Prévia ao lado]`; paisagem `[ResumoTreinoCard, Seus treinos] | [Prévia] | [Últimas sessões]`. No tablet a prévia não abre sheet: troca conforme o treino tocado. Sessão ativa continua na coluna do celular.

**Ciclo:** retrato `[ResumoCiclo, botão primário, PilulaHoje, AcoesCartela] | [HojeCiclo, OntemCiclo, link Calendário, mês do calendário]`; paisagem `[ResumoCiclo, botão primário, AcoesCartela] | [PilulaHoje, HojeCiclo, OntemCiclo, link] | [mês do calendário]`.

**Saúde:** retrato `ProximaConsultaCard` em cima + `[ConsultasSection, ExamesSection] | [AgendaRemediosSection, Estoque dos remédios, PesoSection]`; paisagem `[ProximaConsultaCard, ConsultasSection] | [ExamesSection, PesoSection] | [AgendaRemediosSection, Estoque dos remédios]`.

**Decisões minhas (fora do mockup, para a Larissa conferir)**
- Tablet = viewport com largura ≥ 48rem (768px) **e** altura ≥ 40rem (640px); paisagem = largura ≥ 64rem (1024px) com a mesma altura. A altura mínima impede que um celular deitado (≈932×430) vire layout de tablet.
- Telas não desenhadas (Perfil, Metas, Notificações, Calendário do ciclo, Ativar ciclo, login, onboarding) e a sessão ativa do Treino continuam na coluna de 420px centralizada. Sheets (`BottomSheet`) continuam com 420px, presos embaixo e centralizados.
- Largura do conteúdo: 760px no retrato (`max-w-190`) e 1100px na paisagem (`max-w-275`), com o `Screen` atual por dentro (mesmo padding do celular).
- No celular, "Sua semana" entra logo depois do `ProgressoDia`.
- Linha do dia: refeição feita aparece no horário em que foi registrada (`createdAt`, fuso BR). Refeição principal pendente aparece num horário de referência: café 08:00, almoço 12:00, jantar 20:00. Lanche pendente não aparece, porque o app nunca gera pendência de lanche (`MAIN_MEAL_TYPES`). Refeição pendente nunca fica "atrasada"; remédio e pílula ficam.
- "Registrar fora do horário" tem Água e Refeição. **Remédio sai:** o app não tem fluxo de dose avulsa fora de um horário cadastrado.
- Estoque: "compre até" = 3 dias antes de acabar; a barra mostra os dias restantes sobre 30.
- Componentes e hooks usados por 2 telas são importados da pasta da tela dona (ex.: `@/app/(app)/mente/components/DiarioCard`), sem mover arquivo. A regra do `apps/web/CLAUDE.md` só manda para `src/components/` o que é usado em mais de 2 telas.
- Girar o tablet remonta os cards que mudam de coluna: um texto digitado e não salvo no Mini-diário se perde. Sheets abertos não fecham, porque ficam fora do arranjo.

## Restrições globais

- Celular sem nenhuma mudança visual, exceto "Sua semana" na Hoje.
- Componentes existentes: sem mudança de visual/texto/ícone. Mudança interna sem efeito visual (extrair subcomponente, prop opcional) pode.
- Tamanho de fonte só pela escala nomeada (`text-xs`…), nunca `text-[13px]` (apps/web/CLAUDE.md).
- Nada de borda ou faixa lateral colorida para destacar item: destaque é fundo (`bg-pink-tint`, `bg-lilac-tint-soft`), selo ou texto.
- Telas PT sem lógica no `.tsx`; lógica em `hooks/`; serviços em `src/server/<domínio>/service.ts` com `db` por parâmetro; rotas finas (zod → `requireUserId` → serviço); `day` via `server/shared/day.ts` (ADR-0001, ADR-0002).
- Hooks novos de dado extra no tablet recebem `enabled` e não buscam nada no celular (`useResource(fetcher, enabled)` já suporta).
- Antes de reportar cada task: `bun check-types` (raiz), `bun --cwd apps/web run test` e `node ~/.claude/tools/tailwind-canonico.mjs packages/ui/src/styles/globals.css --fix <arquivos tocados>` (raiz).
- Verificação visual: `/dev-up 3001`, Chrome com `resize_window` em 390×844 (celular), 820×1180 (retrato) e 1180×820 (paisagem), com dado real renderizado.
- Pré-requisito do banco: se a migration `0032` ainda não foi aplicada, `bun db:migrate`.

## Pontos de revisão

1. **Ação na Linha do dia ou na Hidratação da Hoje** deixa `ProgressoDia` e "Sua semana" desatualizados: depois de qualquer registro feito na Hoje, recarregar `/api/today` e `/api/today/week`. Conferir na tela: tomar um remédio pela linha deve mudar o anel na hora.
2. **Iniciar treino com uma sessão já ativa** (`POST /api/workouts/[id]/sessions` → 409): ir para `/treino`, que mostra a sessão ativa, sem toast de erro.
3. **Celular deitado** (932×430) e **desktop baixo**: continuam na coluna do celular. Conferir com `resize_window` 932×430.
4. **Conta vazia** (sem remédio, refeição pendente, treino, sessão concluída, estoque ou check-in): a Linha do dia mostra "Nada com horário hoje"; "Iniciar um treino", "Últimas sessões", "Prévia" e "Estoque" somem; o humor do mês mostra o mês com os dias sem cor; a ansiedade da semana mostra o texto "Sem registros de ansiedade nesta semana".
5. **Voltar do Android no Treino em tablet:** com a prévia ao lado, não existe camada aberta, então o voltar não pode ser engolido (`useBackStack` só conta a prévia no celular).

---

### Task 1: Fundação do tablet (moldura, TabBar, layout, docs)

**Arquivos:**
- Modificar: `apps/web/src/index.css`: `@custom-variant tablet (@media (min-width: 48rem) and (min-height: 40rem));` (conferir a sintaxe com `find-docs` Tailwind v4).
- Criar: `apps/web/src/lib/use-layout.ts`
- Criar: `apps/web/src/components/app-frame.tsx`
- Criar: `apps/web/src/components/tablet-layout.tsx`
- Modificar: `apps/web/src/app/layout.tsx:44` (wrapper vira `<AppFrame>`)
- Modificar: `apps/web/src/components/tab-bar.tsx` (links dentro de um `div` `mx-auto flex w-full max-w-150 items-stretch justify-around`)
- Modificar: `apps/web/src/components/loading-overlay.tsx:21` (+`tablet:max-w-none`; atualizar o comentário)
- Modificar: `apps/web/src/app/(app)/treino/page.tsx` (`SessaoAtiva` dentro de `div` `mx-auto flex w-full max-w-105 flex-1 flex-col`)
- Modificar: as 6 páginas de aba envolvem o conteúdo em `<WideFrame>`
- Modificar: `PRODUCT.md:15`, `DESIGN.md:113`, `DESIGN.md:229`: trocar "sem layout desktop alternativo" pela regra do tablet (as duas primeiras linhas de "Design aprovado" + o critério de largura e altura).

**Interfaces (produz):**
- `use-layout.ts`: `export type Layout = "phone" | "portrait" | "landscape"`; `export const TABLET_MEDIA = "(min-width: 48rem) and (min-height: 40rem)"`; `export const LANDSCAPE_MEDIA = "(min-width: 64rem) and (min-height: 40rem)"`; `export function useLayout(): Layout`. Usa `useSyncExternalStore` com `matchMedia`; snapshot do servidor = `"phone"`. Comentário: `TABLET_MEDIA` precisa bater com a `@custom-variant tablet` do `index.css`.
- `app-frame.tsx`: `export const WIDE_ROUTES = ["/home", "/corpo", "/treino", "/mente", "/ciclo", "/saude"] as const` (match exato do pathname); `export function AppFrame({ children })`. Classes atuais + `tablet:max-w-none tablet:shadow-none` quando a rota é larga.
- `tablet-layout.tsx`:
  - `WideFrame({ children })`: `mx-auto w-full`, `max-w-190` no retrato e `max-w-275` na paisagem, nada no celular;
  - `ByLayout({ phone, portrait, landscape }: Record<Layout, ReactNode>)`: renderiza só o do layout atual;
  - `Columns({ className, children })`: `grid items-start gap-5`;
  - `Column({ children })`: `flex flex-col gap-4`.

- [x] **Passo 1:** implementar os arquivos acima.
- [x] **Passo 2:** `bun check-types` e `bun --cwd apps/web run test` passam.
- [ ] **Passo 3:** na tela, em 390×844, todas as abas idênticas ao `master`. Em 820×1180, as abas ocupam até 760px centralizados com o menu no centro, e Perfil e Metas continuam na coluna de 420px com sombra. Em 932×430, coluna do celular. A sessão ativa do Treino fica na coluna de 420px.
  - Parcial: visto 820×1180 (Corpo, Treino, Mente e Saúde a 760px; Perfil e Metas a 420px), 932×430 e a Hoje em 390×844. Falta comparar cada aba em 390×844 com o `master` e ver a sessão ativa do Treino (iniciar sessão grava no banco).

> **Desvios da Task 1:**
> - `WideFrame` também leva `flex flex-1 flex-col`. Sem isso, o celular mudava: o `RituaisGrid` parava de esticar, e `HomeError` e `CicloError` perdiam a centralização.
> - O comando de teste certo é `bun run --cwd apps/web test`. O `bun --cwd apps/web run test` imprime a ajuda do bun.
> - Depois da revisão, a pedido da Larissa: no tablet, tudo fica 12,5% maior (`zoom: 1.125` no `html`, pela variante `tablet` e pela variável `--zoom` no `index.css`). As alturas de viewport passam a usar `min-h-app` e `max-h-sheet`, que dividem `dvh` por `--zoom`. Com isso, a coluna de 420px e os sheets ficam com 472px na tela.
- [ ] **Passo 4:** parar para a revisão da Larissa (sem commit).

### Task 2: "Sua semana" (endpoint + card, celular e tablet)

**Arquivos:**
- Criar: `apps/web/src/lib/progress.ts`
- Modificar: `apps/web/src/app/(app)/home/hooks/format.ts` (`dayProgress` delega a `progressCount`; + `weekProgressLabel`)
- Modificar: `apps/web/src/lib/api-types.ts` (+`WeekProgressDay`)
- Criar: `apps/web/src/server/today/week.ts`, `apps/web/src/server/today/week.test.ts`
- Criar: `apps/web/src/app/api/today/week/route.ts`
- Criar: `apps/web/src/app/(app)/home/hooks/useSemana.ts`, `apps/web/src/app/(app)/home/components/SuaSemana.tsx`
- Modificar: `apps/web/src/app/(app)/home/page.tsx` (celular: `SuaSemana` depois de `ProgressoDia`)
- Teste: `apps/web/src/app/(app)/home/hooks/format.test.ts`

**Interfaces (produz):**
- `progress.ts`: `export type ProgressInput = { water: { done: number; target: number }; meals: { done: number; target: number }; meds: { taken: number; total: number }; workout: { has: boolean; done: boolean } }`; `export function progressCount(i: ProgressInput): { done: number; total: number }`. Mesma regra do `dayProgress` atual: treino vale 1 só se `has`.
- `WeekProgressDay = { day: string; done: number; total: number; future: boolean }`.
- `week.ts`: `weekProgress(db: Db, userId: string, now?: Date): Promise<WeekProgressDay[]>`. 7 dias seg→dom de `weekDays(dayFor(now))`. Dia futuro: `{ done: 0, total: 0, future: true }` sem consulta. Dia passado ou hoje: compõe `getWaterDay` + `portions`, `getMealsDay`, `getIntakesDay`, `getPillToday`, `completedSessionOn`, com metas, perfil e `listWorkouts` lidos uma vez.
- `GET /api/today/week` → `{ days: WeekProgressDay[] }`.
- `useSemana(): { days: WeekProgressDay[] | null; reload: () => void }`.
- `weekProgressLabel(days): string` → `"N dias com mais da metade das metas"` (conta `total > 0 && done / total > 0.5`); com N = 1, `"1 dia com mais da metade das metas"`.
- `SuaSemana({ days, today, stacked }: { days: WeekProgressDay[]; today: string; stacked?: boolean })`: visual do mockup (`semana()` em `hoje-tablet-v5.html`): anéis de 34px, ou 28px se `stacked`; anel `stroke-green-mid` quando completo, senão `stroke-lilac`; hoje com `bg-lilac-tint`; dia futuro com anel vazio. Sem o selo "novo na Hoje".

- [ ] **Passo 1:** testes em `week.test.ts`:
  - `"dia de hoje bate com o getToday"`: água + refeição + toma registradas; `done` e `total` de hoje iguais a `progressCount` aplicado ao `getToday`;
  - `"dias depois de hoje vêm future: true"`;
  - `"7 dias, de segunda a domingo"`.
  Em `format.test.ts`: `weekProgressLabel` com 0, 1 e 5 dias acima da metade, e dia com `total` 0 fora da conta.
- [x] **Passo 2:** rodar e ver falhar (`bun --cwd apps/web run test`).
- [x] **Passo 3:** implementar.
- [x] **Passo 4:** testes e `bun check-types` passam.
- [ ] **Passo 5:** na tela, em 390×844, "Sua semana" aparece abaixo do progresso com os dias reais. Registrar água na Corpo e voltar à Hoje atualiza o anel de hoje.
  - Parcial: o card foi visto em 390×844, numa conta sem registros. Durante o load, o placeholder segura a altura: "Como você está?" ficou em y=320 antes e depois da resposta. Não registrei água para não gravar em produção.

> **Desvios da Task 2:**
> - No celular, `SuaSemana` usa `stacked`. A versão lado a lado precisa de uns 354px e o celular tem 314px úteis.
> - Enquanto os dados carregam, o card aparece como placeholder da mesma altura.
> - O card recarrega no `visibilitychange`, como o `useHome`.
> - O `aria-label` de cada anel diz o dia, por exemplo "Segunda, 3 de 8 metas". Vem de `weekDayAriaLabel`.
- [ ] **Passo 6:** parar para revisão (sem commit).

### Task 3: Hoje no tablet

**Arquivos:**
- Criar: `apps/web/src/app/(app)/home/hooks/timeline.ts`, `apps/web/src/app/(app)/home/hooks/timeline.test.ts`
- Criar: `apps/web/src/app/(app)/home/hooks/useLinhaDoDia.ts`, `apps/web/src/app/(app)/home/hooks/useIniciarTreino.ts`
- Criar: `apps/web/src/app/(app)/home/components/LinhaDoDia.tsx`, `apps/web/src/app/(app)/home/components/IniciarTreino.tsx`
- Modificar: `apps/web/src/app/(app)/home/hooks/useHome.ts` (+`saveNote`)
- Modificar: `apps/web/src/app/(app)/corpo/hooks/useRemedios.ts`, `useRefeicoes.ts`, `useHidratacao.ts`, `useGoals.ts`, `apps/web/src/app/(app)/treino/hooks/useTreinos.ts` (+parâmetro `enabled = true` repassado ao `useResource`)
- Modificar: `apps/web/src/app/(app)/treino/components/TreinoList.tsx` (extrair `TreinoRow`, sem mudança visual)
- Modificar: `apps/web/src/app/(app)/home/page.tsx`

**Interfaces:**
- Consome: `SuaSemana`, `useSemana` (Task 2); `ByLayout`, `Columns`, `Column`, `WideFrame`, `useLayout` (Task 1).
- `timeline.ts`:
  - `export const MEAL_REFERENCE_TIME = { breakfast: "08:00", lunch: "12:00", dinner: "20:00" } as const`;
  - `export type TimelineItem = { key: string; time: string; kind: "med" | "pill" | "meal"; title: string; subtitle: string; status: "done" | "late" | "now" | "todo"; slot?: IntakeSlot; mealType?: MealType }`;
  - `export function buildTimeline(input: { intakes: IntakeSlot[]; pill: PillToday | null; meals: Meal[]; pendingTypes: MealType[]; now: string }): TimelineItem[]`, com `now` = "HH:mm" BR. Ordena por horário. Remédio ou pílula não tomados com `time < now` ficam `late`. Refeição pendente fica `todo`. O primeiro `todo` vira `now`.
  - Textos:
    - remédio: título = nome, subtítulo = `formatDose(doseAmount, doseUnit)`, com `" · atrasado"` quando `late`;
    - pílula: título "Pílula", subtítulo = `pill.label`;
    - refeição feita: título = `MEAL_LABELS`, subtítulo = `formatMealItems(items)` (de `corpo/hooks/format.ts`);
    - refeição pendente: subtítulo "ainda não registrado".
- `useLinhaDoDia(enabled: boolean, onChanged: () => void)`: compõe `useRemedios(enabled)` e `useRefeicoes(enabled)`, com relógio por minuto. Retorna `{ items, doneCount, act(item), mealModal }`. `act`: `med` → `toggle` do `useRemedios`; `pill` → `togglePill`; `meal` → abre o `MealModal` com o tipo. Toda ação bem-sucedida chama `onChanged`.
- `LinhaDoDia({ items, doneCount, onAct, onWater, onMeal })`: visual de `linhaReg()` no mockup, com `Tomar` (coral), `Registrar` (verde, sólido no item "agora") e círculo para a pílula. O rodapé "Registrar fora do horário:" tem só Água e Refeição. Sem item: "Nada com horário hoje". Sem o selo "novo".
- `useIniciarTreino(enabled: boolean)`: `{ workouts: WorkoutWithExercises[] (os 3 primeiros de useTreinos(enabled)), start(id): Promise<void> }`. `start` faz `POST /api/workouts/${id}/sessions`; com 201 ou 409, `router.push("/treino")`; outros erros → `toastError`.
- `TreinoRow({ workout, starting, onStart, onPreview })`: a linha atual da `TreinoList`, que passa a usá-la dentro do `SwipeableRow`. Recebe também `selected?: boolean` → `bg-pink-tint` em vez de `bg-white` (usado na Task 6).
- `IniciarTreino({ workouts, onStart })`: cabeçalho "Iniciar um treino" + link "Ver todos" (`/treino`, `text-pink-deep`); linhas `TreinoRow` (tocar na linha → `/treino`). Some sem treinos.
- `useHome().saveNote(note: string): Promise<boolean>`: mesmo POST do `useMente.saveNote` (`/api/checkins/notes` com o `mood` de hoje), com o mesmo `toastError`.
- Página: celular = `SaudacaoHeader, ProgressoDia, SuaSemana, HumorCard, RituaisGrid, ConsultaCard`. Retrato e paisagem conforme "Design aprovado". Hidratação = `HidratacaoSection` + `WaterModal` com `useGoals(enabled)` e `useHidratacao(…, enabled)`. Mini-diário = `DiarioCard` da Mente com `saveNote`. Modais fora do `ByLayout`. `onChanged` = `reload` do `useHome` + `reload` do `useSemana`.

- [ ] **Passo 1:** testes em `timeline.test.ts`:
  - `"ordena por horário"`;
  - `"remédio não tomado antes de agora fica atrasado"`;
  - `"refeição pendente nunca fica atrasada e usa o horário de referência"`;
  - `"lanche pendente não entra"`;
  - `"refeição feita usa o horário do createdAt no fuso BR"`;
  - `"primeiro item a fazer vira agora"`;
  - `"pílula entra com o label"`.
- [x] **Passo 2:** rodar e ver falhar.
- [x] **Passo 3:** implementar.
- [x] **Passo 4:** testes e `bun check-types` passam.
- [ ] **Passo 5:** na tela, em 820×1180 e 1180×820, conferir:
  - Parcial:
    - Visto: o arranjo nos dois tamanhos; o `MealModal` abrindo no Almoço; em 390×844, só `/api/today` e `/api/today/week` na rede.
    - Não testado, porque grava em produção: tomar remédio, o play do treino, salvar no Mini-diário. A conta não tem remédio nem treino.
  - arranjo igual ao mockup;
  - tomar um remédio pela linha atualiza o anel e "Sua semana";
  - "Registrar" abre o `MealModal` no tipo certo;
  - o play leva a `/treino` com a sessão aberta;
  - salvar no Mini-diário aparece em "Seus registros" da Mente;
  - em 390×844, a Hoje fica igual à da Task 2 e a aba Network não mostra `/api/intakes` nem `/api/workouts`.
- [ ] **Passo 6:** parar para revisão (sem commit).

> **Desvios da Task 3:**
> - Novo `home/hooks/useHoje.ts` com a fiação de `enabled`, `onChanged` e `WaterModal`, para que a `page.tsx` só renderize.
> - `TreinoRow` ganhou `disabled?`, para a `TreinoList` continuar travando os plays enquanto um treino inicia.
> - No tablet, refeições e hidratação recarregam no `visibilitychange`.
> - `useLinhaDoDia` devolve `loading`, e "Nada com horário hoje" não aparece enquanto carrega.

### Task 4: Corpo no tablet + Água na semana

**Arquivos:**
- Modificar: `apps/web/src/server/water/service.ts` (+`waterWeek`), teste em `apps/web/src/server/water/service.test.ts` (criar)
- Criar: `apps/web/src/app/api/water/week/route.ts`
- Criar: `apps/web/src/app/(app)/corpo/hooks/useAguaSemana.ts`, `apps/web/src/app/(app)/corpo/components/AguaSemana.tsx`
- Modificar: `apps/web/src/app/(app)/corpo/hooks/format.ts` (+`waterWeekLabel`), `format.test.ts`
- Modificar: `apps/web/src/app/(app)/corpo/page.tsx`

**Interfaces:**
- `waterWeek(db: Db, userId: string, now?: Date): Promise<{ day: string; totalMl: number }[]>`: 7 dias seg→dom, uma consulta com soma agrupada por `day`, dia sem registro = 0.
- `GET /api/water/week` → `{ days }`.
- `useAguaSemana(enabled: boolean): { days: { day: string; totalMl: number }[] | null; reload }`. A página chama `reload` depois de `addPortion`, `addWater` e `removeLast`.
- `waterWeekLabel(days, goalMl, today): string` → `"Meta batida em N de M dias · média X ml"`, com M = dias até hoje e média arredondada sobre esses M dias.
- `AguaSemana({ days, goalMl, today })`: visual de `aguaSemana()` no mockup, com título "Água na semana" e sem o selo "sugestão". Barras: `bg-lilac` quando bateu a meta, senão `bg-lilac-tint`; hoje com anel (`ring-2 ring-lilac ring-offset-2`).

- [x] **Passo 1:** testes:
  - `waterWeek`: soma do dia, dia sem registro = 0, 7 dias em ordem;
  - `waterWeekLabel`: meio da semana (M < 7), média arredondada.
- [x] **Passo 2:** ver falhar. **Passo 3:** implementar. **Passo 4:** testes e tipos passam.
- [ ] **Passo 5:** na tela, retrato e paisagem conforme o mockup; tocar na gota atualiza a barra de hoje; celular igual ao `master`.
  - Parcial:
    - Visto: retrato 880×1408, paisagem 1408×880 e celular, que não chama `/api/water/week`.
    - Não testado, porque grava em produção: tocar na gota.
- [ ] **Passo 6:** parar para revisão (sem commit).

> **Desvios da Task 4:**
> - Novo `corpo/hooks/useCorpo.ts`, para que a `page.tsx` só renderize.
> - O `reload` do `useAguaSemana` não faz nada no celular.
> - No tablet, hidratação e refeições recarregam no `visibilitychange`.
> - As barras da semana têm `aria-label` com o dia (`waterBarLabel`).

### Task 5: Mente no tablet + Humor do mês + Ansiedade na semana

**Arquivos:**
- Modificar: `apps/web/src/app/(app)/mente/hooks/mente-helpers.ts` (+`monthMoods`, `weekAnxiety`, `anxietyPeakLabel`), `mente-helpers.test.ts`
- Criar: `apps/web/src/app/(app)/mente/hooks/useMenteHistorico.ts`
- Criar: `apps/web/src/app/(app)/mente/components/HumorMes.tsx`, `AnsiedadeSemana.tsx`
- Modificar: `apps/web/src/app/(app)/mente/page.tsx`

**Interfaces:**
- `monthMoods(month: string /* YYYY-MM */, checkins: Checkin[]): { leading: number; days: { day: string; mood: Mood | null }[] }`. `leading` = espaços antes do dia 1 numa grade que começa na segunda. Ex.: 2026-11 → 6; 2026-12 → 1.
- `weekAnxiety(checkins: Checkin[], week: string[]): (number | null)[]`.
- `anxietyPeakLabel(values: (number | null)[]): string | null` → `"Mais agitada na quarta"` (dia por extenso, minúsculo). Com menos de 2 valores → `null`.
- `useMenteHistorico(today: Checkin | null, enabled: boolean): { checkins: Checkin[] }`. Faz `GET /api/checkins/history?limit=31`, com o check-in de hoje do `useMente` por cima do dia de hoje, para o humor e a ansiedade recém-marcados aparecerem na hora.
- `HumorMes({ monthLabel, grid })`: título `"Seu humor em {mês}"`, células com `MOOD_RECORD_COLOR`, dia sem humor em `bg-lilac-tint-soft` e legenda do mockup. A frase explicativa do mockup não entra.
- `AnsiedadeSemana({ values, label })`: SVG do mockup (`ansiedadeSemana()`), com gradiente `#a8d5ba`→`#f3b6d0` (o mesmo do `AnxietyCard`), dias S T Q Q S S D e rodapé `label` + "Tranquilo ↓ · Agitado ↑". Sem valores: "Sem registros de ansiedade nesta semana".
- Semana = `week.map((d) => d.day)` do `useMente`.

- [x] **Passo 1:** testes:
  - `monthMoods` com novembro (leading 6) e dezembro de 2026 (leading 1), e dia sem check-in = `null`;
  - `weekAnxiety` alinhado à semana;
  - `anxietyPeakLabel` com pico na quarta e com menos de 2 valores.
- [x] **Passo 2:** ver falhar. **Passo 3:** implementar. **Passo 4:** testes e tipos passam.
- [ ] **Passo 5:** na tela, retrato e paisagem conforme o mockup; marcar um humor pinta o dia de hoje no mês; mover o slider muda o ponto de hoje; celular igual ao `master`.
  - Parcial:
    - Visto: retrato, paisagem, celular sem `/api/checkins/history` e conta vazia (Ponto 4).
    - Não testado, porque grava em produção: marcar humor e mover o slider.
- [ ] **Passo 6:** parar para revisão (sem commit).

> **Desvios da Task 5:**
> - Novo `mente/hooks/useMenteTablet.ts`.
> - O gradiente da ansiedade usa `userSpaceOnUse`: com valores iguais, o traço sumia.
> - Enquanto carrega, o card da ansiedade reserva a altura do gráfico.
> - As células do mês têm `aria-label`, por exemplo "7 de dezembro: bem" (`monthDayMoodLabel`).
> - `anxietyPeakLabel` usa "no sábado" e "no domingo".

### Task 6: Treino no tablet + Prévia ao lado + Últimas sessões

**Arquivos:**
- Modificar: `apps/web/src/server/workout/session.ts` (+`listRecentSessions`), `session.test.ts`
- Criar: `apps/web/src/app/api/sessions/recent/route.ts`
- Modificar: `apps/web/src/lib/api-types.ts` (+`RecentSession`)
- Modificar: `apps/web/src/app/(app)/treino/components/PreviaTreino.tsx` (extrair `PreviaExercicios`, sem mudança visual)
- Criar: `apps/web/src/app/(app)/treino/components/PreviaPainel.tsx`, `UltimasSessoes.tsx`
- Criar: `apps/web/src/app/(app)/treino/hooks/useUltimasSessoes.ts`
- Modificar: `apps/web/src/app/(app)/treino/hooks/format.ts` (+`recentSessionLabel`), `format.test.ts`
- Modificar: `apps/web/src/app/(app)/treino/components/TreinoList.tsx` (+`selectedId?`, repassado a `TreinoRow.selected`)
- Modificar: `apps/web/src/app/(app)/treino/page.tsx`

**Interfaces:**
- Consome: `TreinoRow` com `selected` (Task 3).
- `RecentSession = { id: string; workoutName: string; startedAt: string; completedAt: string; setsDone: number }`.
- `listRecentSessions(db: Db, userId: string, limit: number)`: só concluídas, `completedAt` desc, `setsDone` = séries `done` da sessão.
- `GET /api/sessions/recent?limit=3` (zod `1..20`, padrão 3) → `{ sessions }`.
- `recentSessionLabel(s: RecentSession): { title: string; detail: string; date: string }` → detalhe `"48 min · 18 séries"` (`"1 série"` no singular, minutos arredondados, mínimo 1) e data `"Qui, 3"` no fuso BR (dia da conclusão).
- `PreviaExercicios({ workout })`: o corpo atual do sheet (resumo + exercícios). `PreviaPainel({ workout, starting, onStart })`: card `rounded-card-lg bg-white p-4 shadow-card` com o mesmo cabeçalho do sheet (`IconChip` pink + nome), `PreviaExercicios` e o mesmo botão "Iniciar treino".
- `UltimasSessoes({ sessions })`: título "Últimas sessões", linhas do mockup com `IconChip` pink de check. Some sem sessões.
- Página no tablet:
  - `previewing` começa no primeiro treino e o toque numa linha troca a prévia;
  - `PreviaTreino` (sheet) só renderiza no celular;
  - `useBackStack(layout === "phone" && previewing ? 1 : 0, …)`;
  - `useUltimasSessoes(enabled)` recarrega depois que a sessão termina (`onExit`).

- [x] **Passo 1:** testes:
  - `listRecentSessions`: ignora sessão aberta, ordena por conclusão, conta só séries feitas;
  - `recentSessionLabel`: singular, arredondamento, data BR.
- [x] **Passo 2:** ver falhar. **Passo 3:** implementar. **Passo 4:** testes e tipos passam.
- [ ] **Passo 5:** na tela, conferir:
  - tablet: tocar num treino troca a prévia e destaca a linha; "Iniciar treino" do painel abre a sessão na coluna de 420px; concluir volta e mostra a sessão em "Últimas sessões";
  - celular: a prévia continua no sheet e o voltar fecha o sheet.
  - Parcial:
    - Visto com treinos e sessões mockados no `fetch`, porque a conta de produção não tem treino: retrato, paisagem, troca da prévia com destaque sem entrada no histórico (Ponto 5), celular com sheet que fecha no voltar e sem `/api/sessions/recent`.
    - Não testado, porque grava em produção: iniciar e concluir sessão.
- [ ] **Passo 6:** parar para revisão (sem commit).

> **Desvios da Task 6:**
> - Novo `treino/hooks/useTreinoPage.ts`, para que a `page.tsx` só renderize.
> - A prévia guarda o id do treino e lê o treino da lista, para refletir edição; se o treino some, volta ao primeiro.
> - "Últimas sessões" também recarrega no `visibilitychange`, só no tablet.

### Task 7: Ciclo no tablet + mês do calendário

**Arquivos:**
- Modificar: `apps/web/src/app/(app)/ciclo/calendario/hooks/useCalendario.ts` (recebe a instância do `useCiclo` e `enabled`)
- Modificar: `apps/web/src/app/(app)/ciclo/calendario/page.tsx` (`useCalendario(useCiclo())`)
- Modificar: `apps/web/src/app/(app)/ciclo/page.tsx`

**Interfaces:**
- `useCalendario(c: ReturnType<typeof useCiclo>, enabled = true)`. Com `enabled` falso, não busca o mês nem o histórico (`useResource(…, enabled)` e guarda no `useEffect` do mês). O resto do retorno fica igual.
- Ciclo no tablet: `MesGrid` como está, alimentado pelo `useCalendario(c, layout !== "phone")`. O `onSave` do `RegistroSheet` da página passa a ser `cal.saveDay`, para o mês se atualizar ao salvar.

- [x] **Passo 1:** implementar. É refactor de hook sem regra nova: os testes existentes de `ciclo/calendario/hooks/format.test.ts` cobrem o grid.
- [x] **Passo 2:** testes e tipos passam.
- [ ] **Passo 3:** na tela, conferir:
  - tablet: mês com as marcas reais nos modos pílula e natural (pode trocar pelo Perfil numa conta de teste); tocar num dia abre o registro e salvar pinta o dia; as setas trocam o mês;
  - `/ciclo/calendario` continua igual;
  - celular: igual ao `master`, sem `/api/cycle/days` na aba Network.
  - Parcial:
    - Visto com o ciclo mockado no `fetch` (a conta de produção não tem ciclo), inclusive o salvar: pílula em retrato e paisagem, natural em retrato, toque no dia abre o registro, salvar pinta o dia, setas trocam o mês, celular só com `/api/cycle`.
    - `/ciclo/calendario` no celular, com o mesmo mock, abre o mês com as marcas.
- [ ] **Passo 4:** parar para revisão (sem commit).

> **Desvios da Task 7:**
> - Novo `ciclo/hooks/useCicloPage.ts`, para que a `page.tsx` só renderize.
> - Com `enabled` falso, `reloadHistory` não faz nada e `saveDay` só repassa ao `useCiclo`.

### Task 8: Saúde no tablet + Estoque dos remédios

**Arquivos:**
- Modificar: `apps/web/src/app/(app)/saude/hooks/format.ts` (+`stockForecast`), `format.test.ts`
- Criar: `apps/web/src/app/(app)/saude/components/EstoqueRemedios.tsx`
- Modificar: `apps/web/src/app/(app)/saude/page.tsx`

**Interfaces:**
- `stockForecast(med: Medication, today: string)`, que retorna um destes:
  - `{ kind: "none" }`: `stock` é `null` ou não há horários;
  - `{ kind: "empty" }`: `stock` ≤ 0;
  - `{ kind: "ok"; daysLeft: number; perDay: number; buyBy: string; ratio: number }`, com:
    - `perDay = times.length`;
    - `daysLeft = floor(dosesLeft(stock, doseAmount) / perDay)`;
    - `buyBy = addDays(today, max(0, daysLeft - 3))`;
    - `ratio = min(1, daysLeft / 30)`.
- `EstoqueRemedios({ medications, today, onRegister })`: visual de `estoque()` no mockup, com título "Estoque dos remédios", sem o selo e sem a frase final.
  - Linha `ok`: nome, `"acaba em ~N dias"` (coral), barra `ratio` e `"{formatDose(stock, unit)} · {perDay} por dia · compre até {dd/mmm}"`.
  - `empty`: "sem estoque".
  - `none`: linha "{nome} sem estoque cadastrado · Cadastrar"; `onRegister(med)` abre o `MedicationModal` de edição.
  - Ordem: menos dias primeiro. Some sem remédios ativos.

- [x] **Passo 1:** testes de `stockForecast`: 28 comprimidos, 1 por dose, 2 horários, hoje 2026-12-07 → 14 dias e compre até 2026-12-18; sem estoque; estoque 0; sem horários; dose fracionada.
- [x] **Passo 2:** ver falhar. **Passo 3:** implementar. **Passo 4:** testes e tipos passam.
- [ ] **Passo 5:** na tela, retrato e paisagem conforme o mockup; marcar uma toma na Corpo e voltar reduz os dias; "Cadastrar" abre a edição do remédio certo; celular igual ao `master`.
  - Parcial:
    - Visto com remédios mockados no `fetch`, porque a conta de produção não tem remédio: retrato, paisagem, "Cadastrar" abrindo "Editar remédio" do remédio certo, celular sem o card e na mesma ordem.
    - Não testado, porque grava em produção: marcar uma toma na Corpo e voltar.
- [ ] **Passo 6:** parar para revisão (sem commit).

> **Desvios da Task 8:**
> - Novo `saude/hooks/useSaude.ts` com o estado dos modais, para que a `page.tsx` só renderize.
> - `stockRows` ordena: sem estoque primeiro, depois menos dias, e "sem estoque cadastrado" por último.
> - Texto de dias com singular e zero: "acaba hoje", "acaba em ~1 dia" (`daysLeftLabel`). Data sem zero à esquerda: "7/dez" (`buyByLabel`).
> - Estoque zerado mostra "sem estoque" com a barra vazia.

### Verificação final

- [x] `bun check-types`, `bun --cwd apps/web run test` e o `tailwind-canonico` nos arquivos tocados (o comando certo de teste é `bun run --cwd apps/web test`: 898 pass).
- [x] Revisão do branch inteiro (`requesting-code-review`, com o `git diff master...` + untracked). Achou 2 Important de revalidação nas Tasks 6–7, corrigidos: o mês do Ciclo e a lista do Treino recarregam ao voltar para o app no tablet.
- [ ] Rodada visual das 6 abas em 390×844, 820×1180, 1180×820 e 932×430, mais Perfil, Metas e sessão ativa no tablet. Cada um dos 5 "Pontos de revisão" conferido na tela.
  - Parcial:
    - Visto: as 6 abas, Perfil e Metas nos 4 tamanhos, sem estouro horizontal; 932×430 na coluna do celular (Ponto 3); Perfil e Metas na coluna estreita no tablet; conta vazia (Ponto 4); voltar do Android no Treino sem camada no tablet (Ponto 5, com mock).
    - Não testado, porque grava em produção ou a conta não tem dado: sessão ativa no tablet, Ponto 1 (tomar remédio pela Linha do dia muda o anel), Ponto 2 (409 ao iniciar treino com sessão ativa).
