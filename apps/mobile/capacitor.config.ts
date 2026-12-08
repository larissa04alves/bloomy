import "dotenv/config";
import type { CapacitorConfig } from "@capacitor/cli";

const url = process.env.CAP_SERVER_URL;
if (!url) {
  throw new Error(
    "CAP_SERVER_URL ausente: defina em apps/mobile/.env (veja .env.example).",
  );
}

const config: CapacitorConfig = {
  appId: "app.bloomy",
  appName: "Bloomy",
  webDir: "www",
  server: {
    url,
    cleartext: url.startsWith("http:"),
  },
};

export default config;
