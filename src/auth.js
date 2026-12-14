import crypto from "node:crypto";

export const COOKIE_NAME = "fp_session";
const SESSION_SECONDS = 30 * 24 * 60 * 60;

export function safeEqual(a, b) {
  const left = Buffer.from(String(a ?? ""));
  const right = Buffer.from(String(b ?? ""));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export function signValue(value, secret) {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}

export function sessionValue(secret, now = Date.now()) {
  const expires = now + SESSION_SECONDS * 1000;
  return `${expires}.${signValue(String(expires), secret)}`;
}

export function verifySessionValue(value, secret, now = Date.now()) {
  const [expires, signature] = String(value || "").split(".");
  if (!expires || !signature) return false;
  if (!/^\d+$/.test(expires)) return false;
  if (Number(expires) < now) return false;
  return safeEqual(signature, signValue(expires, secret));
}

export function readCookie(header, name) {
  for (const part of String(header || "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export function sessionCookie(value, { secure, maxAge = SESSION_SECONDS }) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${maxAge}`,
    "SameSite=Lax",
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax`;
}

/**
 * The OAuth state carries the platform and an expiry, signed so a stranger
 * cannot start a login flow on the owner's behalf.
 */
export function signState({ platform, seconds = 600 }, secret, now = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({ p: platform, exp: now + seconds * 1000, n: crypto.randomUUID() }),
  ).toString("base64url");
  return `${payload}.${signValue(payload, secret)}`;
}

export function verifyState(token, secret, platform, now = Date.now()) {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature) return null;
  if (!safeEqual(signature, signValue(payload, secret))) return null;

  let data;
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!data || data.p !== platform) return null;
  if (typeof data.exp !== "number" || data.exp < now) return null;
  return data;
}
