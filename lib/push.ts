import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

let configured = false;

function configure() {
  if (configured) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );
  configured = true;
}

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag?: string;
};

type Sub = { id: string; endpoint: string; p256dh: string; auth: string };

export async function sendPushToUser(userId: string, payload: PushPayload) {
  configure();
  const admin = createAdminClient();

  const { data } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", userId);

  const subs = (data ?? []) as unknown as Sub[];
  let sent = 0;

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload)
      );
      sent++;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        // abonelik artık geçersiz, temizle
        await admin.from("push_subscriptions").delete().eq("id", sub.id);
      }
    }
  }

  return sent;
}