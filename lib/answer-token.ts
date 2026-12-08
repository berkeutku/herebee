import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Bildirimdeki "Evet / Hayır" butonları için imzalı bilet.
 * Böylece telefon uygulamayı açmadan, güvenli şekilde cevap gönderebilir.
 */
export type AnswerPayload = {
  u: string; // user id
  s: string; // slot id
  c: string; // course id
  d: string; // "2026-12-08"
};

function secret() {
  const s = process.env.CRON_SECRET;
  if (!s) throw new Error("CRON_SECRET .env.local içinde tanımlı değil.");
  return s;
}

function sign(data: string) {
  return createHmac("sha256", secret()).update("herebee-answer:" + data).digest("base64url");
}

export function createAnswerToken(p: AnswerPayload) {
  const data = Buffer.from(JSON.stringify(p)).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function verifyAnswerToken(token: string): AnswerPayload | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as AnswerPayload;
    // Bilet en fazla 8 gün geçerli
    const age = Date.now() - new Date(`${p.d}T00:00:00Z`).getTime();
    if (age > 8 * 864e5) return null;
    return p;
  } catch {
    return null;
  }
}
