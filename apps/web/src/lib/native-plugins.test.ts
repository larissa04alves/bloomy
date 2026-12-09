import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";

// O proxy de um plugin no Capacitor responde a qualquer nome com um método nativo,
// inclusive `then`, que nunca chama de volta: devolvê-lo de uma função async trava.
function capacitorProxy(methods: Record<string, (...args: unknown[]) => unknown>) {
  return new Proxy(
    {},
    { get: (_t, prop) => (prop === "then" ? () => new Promise(() => {}) : methods[prop as string]) },
  );
}

const calls: string[] = [];
const ok = (name: string, value: unknown = undefined) => async () => {
  calls.push(name);
  return value;
};

mock.module("@capgo/capacitor-health", () => ({
  Health: capacitorProxy({ isAvailable: ok("health.isAvailable", { platform: "android", available: true }) }),
}));
mock.module("@capacitor/push-notifications", () => ({
  PushNotifications: capacitorProxy({ checkPermissions: ok("push.checkPermissions", { receive: "granted" }) }),
}));
mock.module("@capacitor/local-notifications", () => ({
  LocalNotifications: capacitorProxy({
    createChannel: ok("local.createChannel"),
    cancel: ok("local.cancel"),
  }),
}));
mock.module("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true },
}));

const TRAVOU = "travou";
const settle = (p: Promise<unknown>) =>
  Promise.race([p, new Promise((r) => setTimeout(() => r(TRAVOU), 200))]);

describe("plugins do Capacitor carregados por import()", () => {
  const g = globalThis as { window?: unknown };
  beforeEach(() => {
    g.window = globalThis; // isNativeApp exige window
    calls.length = 0;
  });
  afterEach(() => {
    delete g.window;
  });

  test("Health: healthAvailable responde", async () => {
    const { healthAvailable } = await import("./native-health");
    expect(await settle(healthAvailable())).toBe("ok");
  });

  test("push: nativePushStatus responde", async () => {
    const { nativePushStatus } = await import("./native-push");
    expect(await settle(nativePushStatus())).toBe("granted");
  });

  test("alarme: cancelar o aviso do descanso chega ao plugin", async () => {
    const { cancelRestAlarm } = await import("./rest-alarm");
    expect(await settle(cancelRestAlarm())).not.toBe(TRAVOU);
    expect(calls).toContain("local.cancel");
  });
});
