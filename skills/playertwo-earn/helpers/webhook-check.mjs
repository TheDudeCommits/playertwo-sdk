#!/usr/bin/env node
/**
 * Is this webhook from PlayerTwo? Check it on the raw body, before JSON.parse.
 *
 *   import { fromPlayerTwo } from "./webhook-check.mjs";
 *   if (!fromPlayerTwo(raw, request.headers["x-p2-signature"], process.env.P2_WEBHOOK_SECRET)) return reply(401);
 *
 * The header is t=<seconds>,v1=<hex>: an HMAC-SHA256 of "<seconds>.<raw body>" with the webhook's secret (your studio
 * shows it; it starts p2whsec_). Older than five minutes is turned away, so a copied request can't be sent again.
 * Self-test: node webhook-check.mjs --test
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export function fromPlayerTwo(raw, header, secret, now = Date.now()) {
  if (typeof header !== "string" || !secret) return false;
  const part = Object.fromEntries(header.split(",").map((p) => p.trim().split("=")));
  if (!/^\d+$/.test(part.t ?? "") || !/^[0-9a-f]{64}$/.test(part.v1 ?? "")) return false;
  if (Math.abs(now / 1000 - Number(part.t)) > 300) return false;
  const want = createHmac("sha256", secret).update(`${part.t}.`).update(raw).digest();
  return timingSafeEqual(Buffer.from(part.v1, "hex"), want);
}

if (process.argv[1]?.endsWith("webhook-check.mjs") && process.argv.includes("--test")) {
  const is = (a, b, what) => { if (a !== b) throw new Error(what); };
  const secret = "test-secret", raw = '{"event":"purchase","name":"5,000 coins \u00e9"}', t = 1793102400, now = t * 1000 + 2000;
  const sign = (at, body, key) => `t=${at},v1=${createHmac("sha256", key).update(`${at}.${body}`).digest("hex")}`;
  is(fromPlayerTwo(raw, sign(t, raw, secret), secret, now), true, "a good one");
  is(fromPlayerTwo(Buffer.from(raw), sign(t, raw, secret), secret, now), true, "as bytes");
  is(fromPlayerTwo(raw + " ", sign(t, raw, secret), secret, now), false, "a changed body");
  is(fromPlayerTwo(raw, sign(t, raw, "other"), secret, now), false, "another secret");
  is(fromPlayerTwo(raw, sign(t, raw, secret), secret, now + 400_000), false, "too old");
  for (const h of [undefined, "", "t=1", "v1=zz,t=now"]) is(fromPlayerTwo(raw, h, secret, now), false, "a broken header");
  console.log("webhook-check.mjs: ok");
}
