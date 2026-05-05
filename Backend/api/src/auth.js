import { webcrypto } from "node:crypto";
import { forbidden, unauthorized } from "./errors.js";

const jwksCache = new Map();
const roleMap = new Set(["end_user", "operator", "admin"]);

function decodeBase64Url(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, "base64");
}

function parseJwt(token) {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw unauthorized("Malformed bearer token");
  }
  const [headerPart, payloadPart, signaturePart] = parts;
  const header = JSON.parse(decodeBase64Url(headerPart).toString("utf8"));
  const payload = JSON.parse(decodeBase64Url(payloadPart).toString("utf8"));
  const signature = decodeBase64Url(signaturePart);
  return {
    header,
    payload,
    signature,
    signingInput: Buffer.from(`${headerPart}.${payloadPart}`, "utf8")
  };
}

async function fetchJwks(config) {
  const jwksUri =
    config.entra.jwksUri ||
    (config.entra.tenantId
      ? `https://login.microsoftonline.com/${config.entra.tenantId}/discovery/v2.0/keys`
      : "");

  if (!jwksUri) {
    throw unauthorized("ENTRA_JWKS_URI or ENTRA_TENANT_ID is required for Entra validation");
  }

  const cached = jwksCache.get(jwksUri);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.keys;
  }

  const response = await fetch(jwksUri);
  if (!response.ok) {
    throw unauthorized("Unable to fetch Entra JWKS");
  }

  const body = await response.json();
  const keys = body.keys || [];
  jwksCache.set(jwksUri, {
    keys,
    expiresAt: Date.now() + 5 * 60 * 1000
  });
  return keys;
}

export function mapRole(payload) {
  const rawRole = payload.role || payload.roles?.[0] || "";
  if (!roleMap.has(rawRole)) {
    throw forbidden("Unsupported role claim", { raw_role: rawRole });
  }
  return rawRole;
}

async function verifyEntraSignature(token, config) {
  const parsed = parseJwt(token);

  if (parsed.header.alg !== "RS256") {
    throw unauthorized("Unsupported JWT algorithm");
  }

  const keys = await fetchJwks(config);
  const jwk = keys.find((candidate) => candidate.kid === parsed.header.kid);
  if (!jwk) {
    throw unauthorized("No matching Entra signing key found");
  }

  const cryptoKey = await webcrypto.subtle.importKey(
    "jwk",
    {
      kty: jwk.kty,
      n: jwk.n,
      e: jwk.e,
      alg: "RS256",
      ext: true
    },
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256"
    },
    false,
    ["verify"]
  );

  const isValid = await webcrypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    parsed.signature,
    parsed.signingInput
  );

  if (!isValid) {
    throw unauthorized("Invalid Entra bearer token signature");
  }

  return parsed.payload;
}

export function validateStandardClaims(payload, config) {
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) {
    throw unauthorized("Bearer token has expired");
  }
  if (payload.nbf && payload.nbf > now) {
    throw unauthorized("Bearer token is not yet valid");
  }
  if (payload.iss !== config.entra.issuer) {
    throw unauthorized("Unexpected token issuer", { issuer: payload.iss });
  }

  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audience.includes(config.entra.audience)) {
    throw unauthorized("Unexpected token audience", { audience });
  }
}

export async function authenticateRequest(req, config) {
  if (config.authMode === "dev") {
    return {
      sub: config.devAuth.sub,
      name: config.devAuth.name,
      role: config.devAuth.role,
      auth_mode: "dev"
    };
  }

  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    throw unauthorized("Missing bearer token");
  }

  const token = authorization.slice("Bearer ".length);
  return buildEntraPrincipalFromToken(token, config);
}

export async function buildEntraPrincipalFromToken(token, config) {
  const payload = await verifyEntraSignature(token, config);
  validateStandardClaims(payload, config);

  return {
    sub: payload.sub || payload.oid,
    name: payload.name || payload.preferred_username || "Unknown User",
    role: mapRole(payload),
    auth_mode: "entra"
  };
}
