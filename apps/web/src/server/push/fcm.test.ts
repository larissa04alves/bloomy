import { describe, expect, test } from "bun:test";

import { fcmOutcome } from "./fcm";

describe("fcmOutcome", () => {
  test("token não registrado é morto", () => {
    expect(fcmOutcome({ code: "messaging/registration-token-not-registered" })).toBe("gone");
  });
  test("token inválido é morto", () => {
    expect(fcmOutcome({ code: "messaging/invalid-registration-token" })).toBe("gone");
  });
  test("erro interno é falha transitória", () => {
    expect(fcmOutcome({ code: "messaging/internal-error" })).toBe("failed");
  });
  test("erro sem código é falha", () => {
    expect(fcmOutcome(new Error("x"))).toBe("failed");
  });
});
