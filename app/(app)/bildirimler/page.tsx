import MarkAllReadButton from "@/components/MarkAllReadButton";
import NotificationSettings from "@/components/NotificationSettings";
import PushToggle from "@/components/PushToggle";
import { createClient } from "@/lib/supabase/server";

type Notification = {
  id: string;
  type: "hatirlatma" | "yoklama";
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

type Settings = {
  reminder_enabled: boolean;
  reminder_minutes: number;
  start_enabled: boolean;
};

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: settingsData } = await supabase
    .from("notification_settings")
    .select("reminder_enabled, reminder_minutes, start_enabled")
    .maybeSingle();
  const settings = (settingsData as Settings | null) ?? {
    reminder_enabled: true,
    reminder_minutes: 10,
    start_enabled: true,
  };

  const { data } = await supabase
    .from("notifications")
    .select("id, type, title, body, created_at, read_at")
    .order("created_at", { ascending: false })
    .limit(50);

  const items = (data ?? []) as unknown as Notification[];
  const unread = items.filter((n) => !n.read_at).length;

  const formatter = new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-3xl font-bold text-navy">Bildirimler</h1>

      <PushToggle />

      <NotificationSettings
        userId={user!.id}
        reminderEnabled={settings.reminder_enabled}
        reminderMinutes={settings.reminder_minutes}
        startEnabled={settings.start_enabled}
      />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-2xl font-bold text-navy">Bildirim geçmişi</h2>
          {unread > 0 && <MarkAllReadButton />}
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl bg-cream p-8 text-center text-navy/70">
            Henüz bildirim yok. Ders saatlerinde burada görünecekler.
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((n) => (
              <li
                key={n.id}
                className={
                  "rounded-2xl p-4 shadow-sm " + (n.read_at ? "bg-cream" : "bg-white ring-2 ring-honey")
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-navy">{n.title}</p>
                    <p className="text-sm text-navy/70">{n.body}</p>
                  </div>
                  <span className="shrink-0 text-xs text-navy/50">{formatter.format(new Date(n.created_at))}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}