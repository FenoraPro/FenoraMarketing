import test from "node:test";
import assert from "node:assert/strict";
import {
  readCookie,
  safeEqual,
  sessionCookie,
  sessionValue,
  signState,
  signValue,
  verifySessionValue,
  verifyState,
} from "../src/auth.js";

const secret = "s".repeat(32);

test("a session round-trips", () => {
  const value = sessionValue(secret);
  assert.equal(verifySessionValue(value, secret), true);
});

test("an expired session is rejected", () => {
  const value = sessionValue(secret, Date.now() - 40 * 24 * 60 * 60 * 1000);
  assert.equal(verifySessionValue(value, secret), false);
});

test("a tampered session is rejected", () => {
  const [expires] = sessionValue(secret).split(".");
  assert.equal(verifySessionValue(`${expires}.bad`, secret), false);
  assert.equal(verifySessionValue("not-a-session", secret), false);
});

test("the cookie has the safety flags", () => {
  const cookie = sessionCookie("abc", { secure: true });
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Secure/);

  const insecure = sessionCookie("abc", { secure: false });
  assert.doesNotMatch(insecure, /Secure/);
});

test("cookie parsing finds the named value", () => {
  assert.equal(readCookie("a=1; fp_session=xyz; b=2", "fp_session"), "xyz");
  assert.equal(readCookie("a=1", "fp_session"), null);
});

test("state is signed, tied to a platform and expires", () => {
  const state = signState({ platform: "facebook" }, secret);

  assert.ok(verifyState(state, secret, "facebook"));
  assert.equal(verifyState(state, secret, "instagram"), null);
  assert.equal(verifyState(`${state}x`, secret, "facebook"), null);
  assert.equal(
    verifyState(signState({ platform: "facebook", seconds: -1 }, secret), secret, "facebook"),
    null,
  );
});

test("safeEqual compares length and value", () => {
  assert.equal(safeEqual("same", "same"), true);
  assert.equal(safeEqual("same", "diff"), false);
  assert.equal(safeEqual("short", "longer"), false);
  assert.equal(signValue("x", secret), signValue("x", secret));
});
