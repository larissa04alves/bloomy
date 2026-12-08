import { Capacitor } from "@capacitor/core";

/** True só dentro do app Capacitor (WebView nativa); false no SSR e no navegador. */
export function isNativeApp(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}
