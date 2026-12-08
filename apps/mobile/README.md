# @bloomy/mobile

Casca Capacitor 8 (Android) que abre o app web em `CAP_SERVER_URL` (`apps/mobile/.env`, produção: `https://bloomy.laridev.com`). Plugins: login Google (`@capgo/capacitor-social-login`), push (`@capacitor/push-notifications`) e alarme do descanso (`@capacitor/local-notifications`).

## Toolchain (uma vez)

JDK 21 via mise e Android SDK em `~/Android/Sdk` (`sdk.dir` em `android/local.properties`, gitignored).

```bash
export JAVA_HOME=~/.local/share/mise/installs/java/temurin-21.0.13.1+2.0.LTS
export ANDROID_HOME=~/Android/Sdk
$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses
$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0"
```

## Gerar o APK

Da raiz, com `JAVA_HOME` e `ANDROID_HOME` exportados como acima:

```bash
bun mobile:sync   # cap sync android (lê CAP_SERVER_URL do .env)
bun mobile:apk    # debug: android/app/build/outputs/apk/debug/app-debug.apk
```

Release (assinado): `bun run --cwd apps/mobile apk:release` faz o `cap sync android` sozinho (a URL do `CAP_SERVER_URL` do momento entra no APK; deixar a de produção) e gera `android/app/build/outputs/apk/release/app-release.apk`. Conferir com `$ANDROID_HOME/build-tools/36.0.0/apksigner verify --verbose <apk>`.

Variante de dev: apontar `CAP_SERVER_URL` para o dev server (ex.: `http://<ip-da-máquina>:3001`), rodar `bun mobile:sync` e gerar o debug. Voltar para a URL de produção antes do release (o `apk:release` já sincroniza).

## Arquivos que não vão para o git

- Keystore de release: `~/.config/bloomy/bloomy-release.keystore` (alias `bloomy`). Fazer backup: sem ela não dá para atualizar o app instalado.
- `android/keystore.properties`: `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. Sem ele o build debug funciona e o release sai sem assinatura. O Gradle não expande `~`: `storeFile` precisa de caminho absoluto.
- `android/app/google-services.json`: baixado do console Firebase (app Android `app.bloomy`). Sem ele o push não funciona, e o `PushNotifications.register()` pode derrubar o app: só gerar o APK depois de colocá-lo.
- O SHA-1 da keystore de release precisa estar no client Android do Google Cloud (pacote `app.bloomy`) para o login Google funcionar.

## Servidor (antes de distribuir o APK)

- Rodar a migration 0033 em produção antes do deploy: o código novo lê a coluna `kind`.
- Envs no deploy: `NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID` e `FIREBASE_SERVICE_ACCOUNT_BASE64`.

## Troca do PWA pelo APK, por aparelho

1. No PWA, sair da conta (e no Chrome, se ativou lembretes lá).
2. Apagar o PWA.
3. Instalar o APK.
4. Entrar e ligar as notificações.
5. Configurações → Bateria → Limites de uso em segundo plano → "Apps que nunca suspendem" → Bloomy.
