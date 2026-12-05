import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendPushToUser } from "@/lib/push";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: "Giriş gerekli" }, { status: 401 });

  const sent = await sendPushToUser(user.id, {
    title: "Buzz! Test bildirimi 🐝",
    body: "Bildirimler çalışıyor. Ders saatlerinde seni uyaracağım!",
    url: "/bildirimler",
  });

  return NextResponse.json({
    message:
      sent > 0
        ? "Test bildirimi gönderildi. Birkaç saniye içinde görünmeli."
        : "Kayıtlı bir cihaz bulunamadı. Önce bildirimleri aç.",
  });
}