# Bloomy como APK Android (Capacitor) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** APK Android instalado por sideload no Galaxy S23 e no Tab S10 Lite que substitui o PWA sem perder nada: login Google, lembretes com o app fechado e alarme do descanso com a tela bloqueada.

**Architecture:** Shell Capacitor (`apps/mobile`) com `server.url` = produção na Vercel; o `apps/web` detecta o app nativo e troca três caminhos: login (idToken nativo → better-auth), lembretes (token FCM registrado em `push_subscription` e enviado pelo `dispatch.ts`) e descanso (notificação local agendada no aparelho). No navegador nada muda.

**Tech Stack:** Capacitor 8 (`@capacitor/core`, `cli`, `android`, `push-notifications`, `local-notifications`), `@capgo/capacitor-social-login`, `firebase-admin`, Next.js 16, better-auth 1.6, Drizzle + libsql, `bun test`.

**Spec:** seção "Design aprovado" abaixo (issue #36).

## Global Constraints

- Nunca commitar. Cada task termina parada, com as mudanças não commitadas, para a dona revisar.
- Dependências novas entram no `workspaces.catalog` do `package.json` raiz e são referenciadas como `"catalog:"`.
- Migration sempre via `bun db:generate`; testar com `DATABASE_URL=file:<scratchpad>/x.db DATABASE_AUTH_TOKEN=local bun run --cwd packages/db db:migrate`. O `apps/web/.env` aponta para PRODUÇÃO: nunca rodar migrate, dev server ou seed com ele puro. Migration em produção só quando a dona pedir, antes do deploy do código que lê `kind`.
- Dev server local: `DATABASE_URL=file:… DATABASE_AUTH_TOKEN=local BETTER_AUTH_URL=http://localhost:3001 CORS_ORIGIN=http://localhost:3001 bun dev:web`.
- Antes de escrever código Next, ler o guia relevante em `apps/web/node_modules/next/dist/docs/` (Next 16 tem breaking changes). API de lib (Capacitor, plugins, firebase-admin, better-auth): conferir com `find-docs`, não com `node_modules`.
- `apps/web/CLAUDE.md`: telas (`page.tsx`) só renderizam, lógica em hooks; serviços em `server/<domínio>/service.ts` com `db: Db` por parâmetro e `import "server-only"`; rotas finas (zod → `requireUserId` → serviço); código EN, UI PT.
- No navegador, nenhum plugin Capacitor é chamado: todo caminho nativo passa por `isNativeApp()`.
- `appId` = `app.bloomy`, `appName` = `Bloomy`.
- Antes de reportar cada task: `bun check-types` (raiz) e `bun test` em `apps/web` passando.
- Passos marcados **[dona]** são de console (Google Cloud, Firebase) ou do aparelho: o implementador para e pede.

## Review Focus

1. Token FCM que já pertence a outra conta (logout cujo DELETE falhou) → o upsert passa o token para a conta atual e ela para de receber os lembretes da anterior. Teste na Task 3.
2. Conta sem nenhum lembrete ligado e com `restAlert` desligado → `saveFcmToken` não grava e apaga o token existente (mesmo comportamento do `saveSubscription`). Teste na Task 3.
3. Credencial do Firebase ausente com VAPID presente (ou o inverso) → a varredura segue entregando pelo canal configurado e pula o outro sem lançar. Teste na Task 3.
4. FCM devolvendo token não registrado/inválido → linha removida (`gone`); qualquer outro erro → `failed`, linha mantida. Teste na Task 3.
5. Descanso ajustado várias vezes e depois pulado → no máximo uma notificação local pendente, e nenhuma depois de pular; fim natural com a tela de treino visível cancela a notificação local antes de ela tocar. Teste na Task 5.

---

## Design aprovado

Aprovado pela dona em 08/12/2026. Etapa 1 de 3: depois vêm a sincronização do Health Connect (#37), com o mínimo para o treino do relógio contar na Hoje e no resumo da semana, e o redesenho da tela de treino.

**Intenção.** A dona usa o Bloomy no celular Android como PWA e quer trocá-lo por um app instalado por APK (sem Play Store agora), porque a etapa seguinte precisa de acesso nativo (Health Connect, para o CrossFit do relógio contar como treino). O APK precisa fazer tudo que o PWA faz hoje no celular. O web (navegador, e PWA para quem quiser) continua igual.

**Metas.**
- APK instalável por sideload/adb no Galaxy S23 e no Galaxy Tab S10 Lite, abrindo o Bloomy de produção. Cada aparelho registra seu próprio token FCM.
- Login com Google dentro do app.
- Lembretes do servidor (água, remédios, treino, mente, consultas/exames, ciclo, estoque baixo, treino esquecido) chegando com o app fechado, e o toque abrindo a rota certa (paridade com `public/sw.js`).
- Alarme do fim do descanso tocando com a tela bloqueada, sem depender de rede.

**Não-metas.** Play Store, Health Connect, widget, iOS, modo offline, mudança visual de telas.

**Anti-metas.** Quebrar o web/PWA (login por redirect, Web Push, alarme via QStash); lembrete duplicado no mesmo aparelho; precisar reinstalar o APK a cada mudança de tela.

**Restrições.** O web depende de servidor (sessão lida no layout, `proxy.ts`, `/api`), então não há export estático. Google bloqueia OAuth em WebView (`403 disallowed_useragent`). Web Push provavelmente não funciona no WebView do Android (não verificado em aparelho; o design assume que não). A máquina não tem JDK nem Android SDK.

**Abordagens.**
- **A (escolhida pela dona):** `server.url` para produção; lembretes por FCM enviados pelo servidor; descanso por notificação local. O alarme do descanso é o aviso que mais precisa ser pontual e o único que o aparelho resolve sozinho (sabe `endsAt`); os lembretes dependem do estado no banco (`server/reminders/slots.ts`).
- **B (rejeitada):** descanso também por FCM via QStash; depende de rede e da pontualidade do FCM.
- **Export estático (rejeitada):** refactor grande e perde a atualização sem reinstalar.
- **Lembretes locais (rejeitada):** o aparelho não sabe o estado do dia.

**Decisões.**
1. Shell `apps/mobile` com Capacitor 8; `server.url` = produção (a doc do Capacitor diz que é para dev; aceito porque a distribuição é por APK). Variante de dev apontando para o dev server local.
2. Helper único de detecção (`Capacitor.isNativePlatform()`).
3. Login: `@capgo/capacitor-social-login` (Google, modo online) com `webClientId` = client web atual; `idToken` → `authClient.signIn.social({ provider: "google", idToken: { token } })`. Precisa de client OAuth Android com o SHA-1 da chave que assina o APK, no mesmo projeto do Google Cloud (a dona tem acesso).
4. Lembretes: `@capacitor/push-notifications` + Firebase ligado ao mesmo projeto. Token FCM vira mais um destino em `push_subscription`; `dispatch.ts` envia por Web Push ou FCM conforme o destino; `slots.ts` não muda. Toque abre a `url`; token morto é removido; logout desregistra; telas de permissão refletem a permissão do Android.
5. Descanso: `@capacitor/local-notifications` agenda para o fim do descanso e cancela ao pular/encerrar; respeita `restAlert`; sem aviso duplicado com a tela de treino aberta; `USE_EXACT_ALARM`. No web continua o QStash.
6. Troca do PWA (decisão do Claude, conferida pela dona): passo manual. Em cada aparelho ela sai da conta no PWA (e no Chrome, se ativou lembretes lá) antes de apagá-lo; o logout já remove a inscrição Web Push.
7. Bateria (idem): sem tela nova; o roteiro inclui pôr o Bloomy em "Apps que nunca suspendem" (One UI). Tela própria só se o teste falhar.
8. APK de release assinado com keystore fora do repo; ícone e nome vindos do PWA (`public/favicon`).

**Pronto quando.** Nos dois aparelhos: login ok; lembrete real chega com o app fechado e abre a rota certa; alarme do descanso toca com a tela bloqueada e sem internet; logout para os lembretes naquele aparelho. No navegador: login, Web Push e alarme via QStash seguem funcionando. `bun check-types` e testes passando.

**Decisões de construção fixadas neste plano** (o design deixou ao construtor): token FCM na própria `push_subscription` (coluna `kind`, token em `endpoint`); envio por `firebase-admin`; credencial em `FIREBASE_SERVICE_ACCOUNT_BASE64` (base64 evita problema de aspas do JSON no `.env`); canais Android `reminders` e `rest`; notificação local do descanso agendada em `endsAt + 1s`, para o fim natural com a tela visível conseguir cancelá-la antes; FCM recebido com o app em primeiro plano é reexibido como notificação local (o plugin não mostra sozinho nesse caso).

---

## Mapa de arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `apps/mobile/{package.json,capacitor.config.ts,tsconfig.json,www/index.html,.gitignore,README.md}` | Shell Capacitor, scripts de build e roteiro de instalação |
| `apps/mobile/android/` | Projeto Android gerado por `cap add android` (manifest, ícones, assinatura) |
| `apps/web/src/lib/native.ts` | `isNativeApp()` |
| `apps/web/src/app/login/hooks/useLogin.ts` | Ramo nativo do login |
| `apps/web/src/lib/native-push.ts` | Permissão, registro FCM, token local, canais, listeners |
| `apps/web/src/lib/push.ts` | Delegação web/nativo das funções que as telas já usam + `pushPermission()` |
| `packages/db/src/schema/reminder.ts` + migration | `kind` e chaves Web Push opcionais |
| `apps/web/src/server/push/{service.ts,fcm.ts}` | `saveFcmToken`; envio FCM |
| `apps/web/src/app/api/push/fcm-tokens/route.ts` | POST/DELETE do token |
| `apps/web/src/server/reminders/dispatch.ts` | Envio por canal |
| `apps/web/src/lib/rest-alarm.ts` | Ramo nativo do alarme + `restEndedInApp()` |
| `packages/env/src/{server,web}.ts`, `turbo.json` | `FIREBASE_SERVICE_ACCOUNT_BASE64`, `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID` |

---

### Task 1: Toolchain Android e shell `apps/mobile` abrindo o Bloomy

**Files:**
- Create: `apps/mobile/package.json`, `apps/mobile/capacitor.config.ts`, `apps/mobile/tsconfig.json`, `apps/mobile/www/index.html`, `apps/mobile/.gitignore`, `apps/mobile/.env.example`
- Create (gerado): `apps/mobile/android/`
- Modify: `package.json` raiz (catálogo + scripts `mobile:sync`, `mobile:apk`)

**Interfaces:**
- Produces: workspace `@bloomy/mobile` com scripts `sync` (`cap sync android`), `apk:debug` (`./gradlew assembleDebug` em `android/`), `apk:release` (`assembleRelease`); `capacitor.config.ts` lendo `CAP_SERVER_URL` de `apps/mobile/.env` e falhando com mensagem clara se faltar.

- [ ] **Step 1: Instalar JDK 21 e Android SDK (cmdline-tools, platform-tools, build-tools e platform da API alvo do Capacitor 8)** em Omarchy/Arch, sem Android Studio. Se algum passo pedir `sudo`, entregar o comando para a dona rodar no terminal dela.
  Verificar: `java -version` mostra 21; `adb version` responde; `ANDROID_HOME` exportado no perfil do shell.
- [ ] **Step 2: Criar `apps/mobile`** com `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` no catálogo. `capacitor.config.ts`: `appId: "app.bloomy"`, `appName: "Bloomy"`, `webDir: "www"`, `server.url = CAP_SERVER_URL`, `server.cleartext` só quando a URL for `http:` (variante de dev). `www/index.html` é placeholder mínimo exigido pelo CLI. `.gitignore`: `.env`, `android/app/google-services.json`, `*.keystore`, `android/keystore.properties`. `.env.example` documenta `CAP_SERVER_URL` (produção = valor de `BETTER_AUTH_URL` do `apps/web/.env`; dev = `http://<IP da máquina>:3001`).
- [ ] **Step 3: `bunx cap add android`** e gerar ícones a partir de `apps/web/public/favicon/web-app-manifest-512x512.png` (`@capacitor/assets` ou à mão nos `mipmap-*`).
- [ ] **Step 4: Gerar APK debug** com `bun run --cwd apps/mobile sync && bun run --cwd apps/mobile apk:debug`.
  Expected: `android/app/build/outputs/apk/debug/app-debug.apk` existe.
- [ ] **Step 5: [dona] Instalar no S23** (`adb install -r` com depuração USB, ou arquivo). Expected: o app abre a tela de login do Bloomy de produção. O login ainda falha (Task 2).
- [ ] **Step 6: `bun check-types`** passa com o workspace novo. Parar, sem commit.

### Task 2: Detecção do app nativo e login Google nativo

**Files:**
- Create: `apps/web/src/lib/native.ts`
- Modify: `apps/web/src/app/login/hooks/useLogin.ts`, `packages/env/src/web.ts`, `apps/web/package.json`, `apps/mobile/package.json`, `package.json` raiz (catálogo)
- Test: sem teste unitário novo (o ramo nativo só roda no aparelho; a verificação é o Step 6)

**Interfaces:**
- Produces: `isNativeApp(): boolean` (falso no SSR e no navegador; `Capacitor.isNativePlatform()` no app). Env client `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID` (mesmo valor de `GOOGLE_CLIENT_ID`), opcional como as outras públicas.

- [ ] **Step 1: [dona] Google Cloud:** no projeto do `GOOGLE_CLIENT_ID`, criar client OAuth tipo Android, pacote `app.bloomy`, SHA-1 da chave debug (`keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android`). O SHA-1 de release entra na Task 6.
- [ ] **Step 2: Adicionar `@capacitor/core` e `@capgo/capacitor-social-login`** ao catálogo, ao `apps/web` (lado JS) e ao `apps/mobile` (lado nativo). Configurar o plugin conforme o README (Android: Credential Manager; se o `authorize` travar no `BridgeActivity`, usar `skipAuthOnlyAuthorizationAfterSignIn: true`).
- [ ] **Step 3: Implementar `isNativeApp()` em `lib/native.ts`** e o ramo nativo em `useLogin.signInWithGoogle`: `SocialLogin.initialize({ google: { webClientId } })` uma vez; `SocialLogin.login({ provider: "google", options: {} })`; `idToken = res.result?.idToken`; `authClient.signIn.social({ provider: "google", idToken: { token: idToken } })`; em sucesso `window.location.assign(getCallbackURL())` (o fluxo com idToken não redireciona). Cancelamento no seletor de contas → só `setPending(false)`, sem toast. Erro → mesmo `toastError` de hoje. No navegador o código atual fica intocado.
- [ ] **Step 4: `bun check-types` e `bun test` (apps/web)** passam.
- [ ] **Step 5: Verificar no web** com o dev server local: login Google por redirect funciona como antes.
- [ ] **Step 6: [dona] Verificar no S23** (deploy de preview ou variante de dev): seletor de contas nativo → entra na Hoje; fechar e abrir o app mantém a sessão. Parar, sem commit.

### Task 3: Canal FCM no servidor

**Files:**
- Modify: `packages/db/src/schema/reminder.ts` (+ migration gerada em `packages/db/src/migrations/`)
- Create: `apps/web/src/server/push/fcm.ts`, `apps/web/src/server/push/fcm.test.ts`, `apps/web/src/app/api/push/fcm-tokens/route.ts`
- Modify: `apps/web/src/server/push/service.ts`, `apps/web/src/server/push/service.test.ts`, `apps/web/src/server/reminders/dispatch.ts`, `apps/web/src/server/reminders/dispatch.test.ts`, `apps/web/src/server/rest-alarm/web-push.ts`, `packages/env/src/server.ts`, `turbo.json`, `apps/web/package.json`, `package.json` raiz (catálogo `firebase-admin`)

**Interfaces:**
- Produces:
  - `push_subscription.kind`: `text("kind", { enum: ["webpush", "fcm"] }).notNull().default("webpush")`; `p256dh` e `auth` passam a nullable. Para `fcm`, `endpoint` guarda o token (comentário no schema dizendo isso).
  - `saveFcmToken(db: Db, userId: string, token: string): Promise<PushSubscription | null>` em `server/push/service.ts`: mesmo `wantsPush`/`dropDeadSubscription` do `saveSubscription`, upsert por `endpoint` trocando `userId`.
  - `POST /api/push/fcm-tokens` body `{ token: string }` (zod: `z.string().min(1).max(4096).regex(/^[\w:-]+$/)`) → `{ subscription }` 201/200, como a rota de subscriptions; `DELETE` body `{ token }` → `removeSubscription(db, userId, token)`, 404 se não achar.
  - `server/push/fcm.ts`: `fcmReady(): boolean`; `sendFcm(token: string, message: { title: string; body: string; url: string; tag: string }, ttlSeconds: number): Promise<"sent" | "gone" | "failed">`; `fcmOutcome(error: unknown): "gone" | "failed"` (puro, exportado para teste).
  - `channelFor(device: Pick<PushSubscription, "kind">, ready: { vapid: boolean; fcm: boolean }): "webpush" | "fcm" | null` exportada de `dispatch.ts`; `sendToDevices` pula o destino quando dá `null`.
  - Env server `FIREBASE_SERVICE_ACCOUNT_BASE64: z.string().min(1).optional()`; também em `turbo.json` `globalEnv`.

- [ ] **Step 1: Escrever os testes que falham**
  - `service.test.ts`, `describe("saveFcmToken")`:
    - `"grava o token como destino fcm"`: `saveFcmToken(db, userId, "tok-1")` → linha com `kind === "fcm"`, `endpoint === "tok-1"`, `p256dh === null`.
    - `"token que era de outra conta passa para a conta atual"`: salva com `other`, depois com `userId` → uma linha só, `userId` atual.
    - `"sem lembrete ligado e sem aviso de descanso, não grava e apaga o token"`: desliga tudo + `restAlert: false` → retorna `null` e `listSubscriptions` vazio para as duas contas.
  - `service.test.ts`, `saveSubscription` existente: `"inscrição web continua com kind webpush"`.
  - `fcm.test.ts`: `fcmOutcome({ code: "messaging/registration-token-not-registered" }) === "gone"`, `fcmOutcome({ code: "messaging/invalid-registration-token" }) === "gone"`, `fcmOutcome({ code: "messaging/internal-error" }) === "failed"`, `fcmOutcome(new Error("x")) === "failed"`.
  - `dispatch.test.ts`, `describe("channelFor")` (função pura nova, ver Interfaces): `channelFor({ kind: "fcm" }, { vapid: false, fcm: true }) === "fcm"`; `channelFor({ kind: "fcm" }, { vapid: true, fcm: false }) === null`; `channelFor({ kind: "webpush" }, { vapid: false, fcm: true }) === null`; `channelFor({ kind: "webpush" }, { vapid: true, fcm: false }) === "webpush"`.
- [ ] **Step 2: Rodar** `bun test src/server/push src/server/reminders` (de `apps/web`). Expected: FAIL nos testes novos.
- [ ] **Step 3: Schema + migration.** Alterar o schema, `bun db:generate`, conferir que o SQL recria a tabela copiando os dados (SQLite não altera nulidade in-place) e que as linhas antigas ficam `webpush`. Rodar o migrate num banco de scratch (Global Constraints).
  Desvio: o drizzle (dialeto turso) gerou `ALTER COLUMN ... TO` do libSQL em vez de recriar a tabela; seguro, com precedente nas migrations 0019 e 0020.
- [ ] **Step 4: Implementar `fcm.ts`** com `firebase-admin` (app inicializado uma vez a partir do JSON decodificado de base64; mensagem com `notification { title, body }`, `data { url, tag }`, `android { priority: "high", ttl: ttlSeconds * 1000, notification: { tag, channelId: "reminders" } }`). Conferir os nomes com `find-docs`.
- [ ] **Step 5: Implementar `saveFcmToken`, a rota e o roteamento no `dispatch.ts`.** `dispatchReminders` só sai cedo se nem VAPID nem Firebase estiverem prontos; `setVapidDetails` só com VAPID; em `sendToDevices`, `channelFor(...) === "fcm"` → `sendFcm(device.endpoint, notification, SEND_OPTIONS.TTL)`, `"gone"` → `dropDeadSubscription`; `null` → pula sem erro. `webPushRestSender`: `kind !== "webpush"` ou chaves nulas → `"failed"` (o descanso nativo nunca agenda no servidor).
- [ ] **Step 6: Rodar** `bun test` (apps/web) e `bun check-types`. Expected: PASS. Parar, sem commit.

### Task 4: Push nativo no app

**Files:**
- Create: `apps/web/src/lib/native-push.ts`
- Modify: `apps/web/src/lib/push.ts`, `apps/web/src/lib/push.test.ts`, `apps/web/src/lib/use-push-sync.ts`, `apps/web/src/components/push-sync.tsx`, `apps/web/src/app/onboarding/hooks/useOnboarding.ts`, `apps/mobile/android/app/` (google-services), `apps/web/package.json`, `apps/mobile/package.json`, `package.json` raiz (catálogo `@capacitor/push-notifications`, `@capacitor/local-notifications`)

**Interfaces:**
- Consumes: `isNativeApp()` (Task 2); `POST/DELETE /api/push/fcm-tokens` (Task 3).
- Produces (`native-push.ts`):
  - `nativePushStatus(): Promise<PushStatus>` (mapeia `PushNotifications.checkPermissions()`: `prompt`/`prompt-with-rationale` → `default`).
  - `enableNativePush(): Promise<PushStatus>`: pede permissão, cria os canais `reminders` e `rest` (importância alta, som e vibração; o descanso com `REST_VIBRATION_PATTERN` se o canal aceitar), `register()`, espera o evento `registration`, guarda o token em `localStorage["bloomy:fcm-token"]` e faz o POST.
  - `disableNativePush(): Promise<void>`: DELETE do token guardado (404 é benigno, como `isMissingSubscriptionError`), `unregister()`, limpa o `localStorage`.
  - `unsubscribeNativeLocal(): Promise<void>`: `unregister()` + limpa, sem API.
  - `listenNativeNotifications(open: (url: string) => void): () => void`: `pushNotificationActionPerformed` → `open(data.url ?? "/home")`; `pushNotificationReceived` (app em primeiro plano) → reexibe via `LocalNotifications.schedule` com `extra.url`, canal `reminders`; `localNotificationActionPerformed` → `open(extra.url)`. Devolve o cleanup.
- Produces (`push.ts`): `pushPermission(): Promise<PushStatus>` (nativo → `nativePushStatus()`, web → `pushStatus()`); `enablePush`, `disablePush`, `resyncPush`, `unsubscribeLocalPush` delegam para o nativo quando `isNativeApp()`, com as assinaturas de hoje.

- [ ] **Step 1: [dona] Firebase:** adicionar o Firebase ao projeto do Google Cloud do login, registrar o app Android `app.bloomy`, baixar o `google-services.json` para `apps/mobile/android/app/` e gerar a chave de service account. Ela põe `FIREBASE_SERVICE_ACCOUNT_BASE64` (base64 do JSON) e `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID` no `apps/web/.env` e roda `bun env:production` quando for publicar.
- [ ] **Step 2: Teste que falha** em `push.test.ts`: `"pushPermission no navegador devolve o mesmo que pushStatus"` (sem window → `"unsupported"`). A parte nativa não roda em `bun test`; a verificação dela é no aparelho (Step 6).
- [ ] **Step 3: Implementar `native-push.ts` e a delegação em `push.ts`.** `usePushSync` e `useOnboarding` passam a ler `await pushPermission()` no efeito. `PushSync` chama `listenNativeNotifications(url => router.push(url))` quando `isNativeApp()`, com cleanup no unmount.
- [ ] **Step 4: Rodar** `bun test` e `bun check-types`. Expected: PASS.
- [ ] **Step 5: Verificar no web:** ligar e desligar um lembrete em /notificacoes continua registrando e removendo a inscrição (nos dois sentidos).
- [ ] **Step 6: [dona] Verificar no S23** com o servidor de preview ou dev apontado para o banco de scratch: ligar lembretes pede a permissão do Android; a linha `fcm` aparece no banco; forçar um lembrete devido (ex.: água abaixo da meta com o horário da varredura) e chamar `/api/cron/reminders` com `CRON_SECRET` → notificação chega com o app fechado; tocar abre `/home`; com o app aberto a notificação também aparece; logout → linha some e nada mais chega. Parar, sem commit.

### Task 5: Alarme do descanso por notificação local

**Files:**
- Modify: `apps/web/src/lib/rest-alarm.ts`, `apps/web/src/lib/rest-alarm.test.ts`, `apps/web/src/app/(app)/treino/hooks/useDescanso.ts`, `apps/mobile/android/app/src/main/AndroidManifest.xml`

**Interfaces:**
- Consumes: `isNativeApp()`; canal `rest` (Task 4).
- Produces (`rest-alarm.ts`):
  - `createNativeRestAlarmClient(deps: { schedule: (at: Date) => Promise<void>; cancel: () => Promise<void> })` → `{ schedule(endsAt: number), cancel() }`, com a mesma fila do `createRestAlarmClient`; agenda em `new Date(endsAt + NATIVE_REST_DELAY_MS)`, `NATIVE_REST_DELAY_MS = 1000`.
  - Deps reais: `LocalNotifications.schedule` com id fixo `REST_NOTIFICATION_ID = 1`, título "Descanso acabou", corpo "Bora para a próxima série.", `extra.url: "/treino"`, `channelId: "rest"`, `schedule: { at, allowWhileIdle: true }` (o id fixo faz cada reagendamento substituir o anterior); `LocalNotifications.cancel({ notifications: [{ id: 1 }] })`.
  - `scheduleRestAlarm`/`cancelRestAlarm` exportados escolhem o cliente por `isNativeApp()`; novo `restEndedInApp(): void` cancela a local no app e é no-op no web.

- [ ] **Step 1: Testes que falham** em `rest-alarm.test.ts`, `describe("createNativeRestAlarmClient")`:
  - `"agenda um segundo depois do fim"`: `schedule(10_000)` → `deps.schedule` recebe `new Date(11_000)`.
  - `"reajustar e pular: o cancelamento sai por último"`: `schedule(1)`, `schedule(2)`, `cancel()` → log `["schedule:1001", "schedule:2001", "cancel"]` na ordem.
- [ ] **Step 2: Rodar** `bun test src/lib/rest-alarm.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementar** o cliente nativo e a escolha por plataforma; em `useDescanso`, no `tick` de fim natural com `restAlert` e `!isLateFinish`, chamar `restEndedInApp()` junto do bipe. Manifest: `USE_EXACT_ALARM`.
- [ ] **Step 4: Rodar** `bun test` e `bun check-types`. Expected: PASS.
- [ ] **Step 5: Verificar no web:** o descanso continua agendando e cancelando pelo `/api/rest-alarm` (Network do DevTools), sem chamada nova.
- [ ] **Step 6: [dona] Verificar no S23:** descanso de 30s, bloquear a tela, modo avião → toca no fim; com a tela de treino aberta → só o bipe, sem notificação; ajustar ±15s e pular → nada toca. Parar, sem commit.

### Task 6: APK de release e roteiro de instalação

**Files:**
- Create: `apps/mobile/README.md`
- Modify: `apps/mobile/android/app/build.gradle` (signingConfig lendo `android/keystore.properties`)

**Interfaces:**
- Consumes: tudo das Tasks 1 a 5.

- [ ] **Step 1: Gerar a keystore de release** fora do repo (`~/.config/bloomy/bloomy-release.keystore`) e o `android/keystore.properties` (gitignored) apontando para ela. Confirmar com `git status` que nenhum dos dois aparece.
- [ ] **Step 2: [dona] Google Cloud:** adicionar o SHA-1 da keystore de release ao client Android (mesmo pacote).
- [ ] **Step 3: `apk:release`** com `CAP_SERVER_URL` de produção. Expected: `app-release.apk` assinado (`apksigner verify` ok).
- [ ] **Step 4: Escrever `apps/mobile/README.md`**: gerar APK (debug e release), variante de dev, onde ficam keystore e `google-services.json`, e o roteiro de troca por aparelho: (1) no PWA, sair da conta (e no Chrome, se ativou lembretes lá); (2) apagar o PWA; (3) instalar o APK; (4) entrar e ligar as notificações; (5) Configurações → Bateria → Limites de uso em segundo plano → "Apps que nunca suspendem" → Bloomy.
- [ ] **Step 5: [dona] Publicar o servidor:** migration em produção e depois o deploy (nessa ordem: o código lê `kind`), com as envs novas sincronizadas.
- [ ] **Step 6: [dona] Verificação final nos dois aparelhos (S23 e Tab S10 Lite)** seguindo o "Pronto quando" do design, e no navegador: login por redirect, Web Push e alarme via QStash. Parar, sem commit.
