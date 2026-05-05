import test from "node:test";
import assert from "node:assert/strict";
import { authenticateRequest, mapRole, validateStandardClaims } from "../Backend/api/src/auth.js";

test("authenticateRequest returns dev principal in dev mode", async () => {
  const principal = await authenticateRequest(
    { headers: {} },
    {
      authMode: "dev",
      devAuth: {
        sub: "dev-user",
        name: "Local Developer",
        role: "admin"
      }
    }
  );

  assert.deepEqual(principal, {
    sub: "dev-user",
    name: "Local Developer",
    role: "admin",
    auth_mode: "dev"
  });
});

test("mapRole accepts supported role and rejects unsupported role", () => {
  assert.equal(mapRole({ role: "operator" }), "operator");
  assert.throws(() => mapRole({ role: "guest" }), /Unsupported role claim/);
});

test("validateStandardClaims rejects mismatched issuer", () => {
  assert.throws(
    () =>
      validateStandardClaims(
        {
          iss: "unexpected",
          aud: "api://vet-pathoai",
          exp: Math.floor(Date.now() / 1000) + 60
        },
        {
          entra: {
            issuer: "https://issuer.example",
            audience: "api://vet-pathoai"
          }
        }
      ),
    /Unexpected token issuer/
  );
});
