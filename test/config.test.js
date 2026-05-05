import test from "node:test";
import assert from "node:assert/strict";
import { loadConfigFromEnv } from "../Backend/api/src/config.js";

test("loadConfigFromEnv accepts local dev mode", () => {
  const config = loadConfigFromEnv({
    APP_ENV: "local-dev",
    AUTH_MODE: "dev",
    DEV_AUTH_ENABLED: "true",
    DEV_USER_ROLE: "admin"
  });

  assert.equal(config.authMode, "dev");
  assert.equal(config.devAuth.role, "admin");
});

test("loadConfigFromEnv rejects dev mode outside local-dev", () => {
  assert.throws(
    () =>
      loadConfigFromEnv({
        APP_ENV: "staging",
        AUTH_MODE: "dev",
        DEV_AUTH_ENABLED: "true"
      }),
    /AUTH_MODE=dev is only allowed/
  );
});

test("loadConfigFromEnv requires entra audience and issuer", () => {
  assert.throws(
    () =>
      loadConfigFromEnv({
        APP_ENV: "staging",
        AUTH_MODE: "entra"
      }),
    /ENTRA_AUDIENCE and ENTRA_ISSUER are required/
  );
});
