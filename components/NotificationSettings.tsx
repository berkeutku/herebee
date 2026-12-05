"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  userId: string;
  reminderEnabled: boolean;
  reminderMinutes: number;
  startEnabled: boolean;
};

export default function NotificationSettings(props: Props) {
  const router = useRouter();
  const [reminderEnabled, setReminderEnabled] = useState(props.reminderEnabled);
  const [reminderMinutes, setReminderMinutes] = useState(String(props.reminderMinutes));
  const [startEnabled, setStartEnabled] = useState(props.startEnabled);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function save() {
    setMessage("");
    const minutes = parseInt(reminderMinutes, 10);
    if (Number.isNaN(minutes) || minutes < 1 || minutes > 60) {
      setMessage("Hatırlatma süresi 1 ile 60 dakika arasında olmalı.");
      return;
    }

    setBusy(true);
    const { error } = await createClient()
      .from("notification_settings")
      .upsert(
        {
          user_id: props.userId,
          reminder_enabled: reminderEnabled,
          reminder_minutes: minutes,
          start_enabled: startEnabled,
        },
        { onConflict: "user_id" }
      );
    setBusy(false);

    if (error) {
      setMessage("Kaydedilemedi: " + error.message);
      return;
    }
    setMessage("Ayarların kaydedildi ✓");
    router.refresh();
  }

  return (
    <div className="rounded-3xl bg-cream p-6 shadow-sm">
      <h2 className="font-heading text-xl font-semibold text-navy">Bildirim ayarları</h2>

      <div className="mt-4 space-y-4">
        <label className="flex items-center gap-3 text-sm font-bold text-navy">
          <input
            type="checkbox"
            className="h-5 w-5 accent-purple-600"
            checked={reminderEnabled}
            onChange={(e) => setReminderEnabled(e.target.checked)}
          />
          Ders başlamadan önce hatırlat
        </label>

        {reminderEnabled && (
          <div className="ml-8">
            <label className="mb-1 block text-sm font-bold text-navy">Kaç dakika önce?</label>
            <input
              type="number"
              min={1}
              max={60}
              value={reminderMinutes}
              onChange={(e) => setReminderMinutes(e.target.value)}
              className="w-28 rounded-xl border border-navy/15 bg-white px-3 py-2 text-navy outline-none focus:border-buzz focus:ring-2 focus:ring-buzz/20"
            />
          </div>
        )}

        <label className="flex items-center gap-3 text-sm font-bold text-navy">
          <input
            type="checkbox"
            className="h-5 w-5 accent-purple-600"
            checked={startEnabled}
            onChange={(e) => setStartEnabled(e.target.checked)}
          />
          Ders başlayınca &quot;Derse gittin mi?&quot; diye sor
        </label>
      </div>

      <button
        onClick={save}
        disabled={busy}
        className="mt-5 rounded-full bg-buzz px-6 py-2 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
      >
        {busy ? "Kaydediliyor..." : "Kaydet"}
      </button>
      {message && <p className="mt-3 text-sm font-bold text-buzz">{message}</p>}
    </div>
  );
}