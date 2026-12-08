"use server";

import { sendPush, type PushSub } from "@/lib/push";
import { getUser } from "@/lib/supabase/server";

type SubJSON = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function savePushSubscription(sub: SubJSON, userAgent: string) {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Giriş yapmalısın." };
  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth || !sub.endpoint.startsWith("https://")) {
    return { error: "Geçersiz abonelik." };
  }

  // Aynı cihaz başka hesapla kayıtlıysa önce o kaydı bırak
  await supabase.from("hb_push_subscriptions").delete().eq("endpoint", sub.endpoint);
  const { error } = await supabase.from("hb_push_subscriptions").insert({
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
    user_agent: userAgent.slice(0, 300),
  });
  if (error) return { error: "Kaydedilemedi: " + error.message };
  return { ok: true };
}

export async function removePushSubscription(endpoint: string) {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Giriş yapmalısın." };
  await supabase.from("hb_push_subscriptions").delete().eq("endpoint", endpoint);
  return { ok: true };
}

/** Bu cihaza hemen bir deneme bildirimi gönderir. */
export async function sendTestPush(endpoint: string) {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Giriş yapmalısın." };
  const { data } = await supabase
    .from("hb_push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("endpoint", endpoint)
    .maybeSingle();
  if (!data) return { error: "Bu cihaz kayıtlı değil, bildirimleri kapatıp tekrar aç." };

  const r = await sendPush(data as PushSub, {
    title: "Bzzz! Bildirimler çalışıyor 🐝",
    body: "Ders saatlerinde sana “Derse gittin mi?” diye soracağım.",
    tag: "herebee-test",
    url: "/panel",
  });
  if (r === "gone") {
    await supabase.from("hb_push_subscriptions").delete().eq("id", data.id);
    return { error: "Bu cihazın aboneliği geçersiz olmuş. Bildirimleri tekrar aç." };
  }
  if (r === "error") return { error: "Bildirim gönderilemedi. Terminaldeki hata mesajına bak." };
  return { ok: true };
}
