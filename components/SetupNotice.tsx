import { DatabaseZap } from "lucide-react";
import { ICON } from "@/lib/ui";

/** Veritabanı tabloları kurulmadıysa veya izin eksikse gösterilen yardım kutusu. */
export default function SetupNotice({ message }: { message: string }) {
  const permission = message.toLowerCase().includes("permission denied");
  return (
    <div className="card card-pad">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-honey-100 text-honey-700">
          <DatabaseZap size={20} {...ICON} />
        </span>
        <div>
          <h2 className="h-card">{permission ? "Veritabanı izni eksik" : "Veritabanı hazır değil"}</h2>
          <p className="mt-1 text-sm text-muted">
            {permission
              ? "HEREBEE tabloları var ama kullanıcıların erişim izni yok. "
              : "Supabase'de HEREBEE tabloları bulunamadı. "}
            Proje klasöründeki <code className="rounded bg-black/[0.05] px-1.5 py-0.5 font-mono text-xs">supabase/schema.sql</code>{" "}
            dosyasını Supabase SQL Editor&apos;de çalıştır, sonra sayfayı yenile.
          </p>
          <p className="mt-3 font-mono text-xs text-subtle">Hata: {message}</p>
        </div>
      </div>
    </div>
  );
}
