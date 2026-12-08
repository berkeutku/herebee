import "server-only";
import * as webpush from "web-push";

export type PushSub = { id: string; endpoint: string; p256dh: string; auth: string };

export type PushMessage = {
  title: string;
  body: string;
  tag?: string;
  url?: string;
  token?: string; // varsa bildirimde Evet/Hayır butonları çıkar
};

let configured = false;
function configure() {
  if (configured) return;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT ?? "mailto:info@herebee.app";
  if (!pub || !priv) throw new Error("VAPID anahtarları .env.local içinde tanımlı değil.");
  webpush.setVapidDetails(subject, pub, priv);
  configured = true;
}

/**
 * Bildirimi gönderir. Cihaz artık geçerli değilse "gone" döner
 * (o abonelik veritabanından silinmeli).
 */
export async function sendPush(sub: PushSub, msg: PushMessage): Promise<"ok" | "gone" | "error"> {
  configure();
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(msg),
      { TTL: 60 * 60 * 3, urgency: "high" },
    );
    return "ok";
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) return "gone";
    console.error("[push] gönderilemedi:", code, (e as Error).message);
    return "error";
  }
}
