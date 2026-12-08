/** Veritabanı tabloları kurulmadıysa veya izin eksikse gösterilen yardım kutusu. */
export default function SetupNotice({ message }: { message: string }) {
  const permission = message.toLowerCase().includes("permission denied");
  return (
    <div className="rounded-blob border-2 border-honey-300 bg-honey-50 p-6">
      <h2 className="font-display text-xl font-bold text-honey-600">
        {permission ? "Veritabanı izni eksik" : "Veritabanı hazır değil"}
      </h2>
      <p className="mt-2 text-foreground/80">
        {permission
          ? "HEREBEE tabloları var ama kullanıcıların bu tablolara erişim izni yok. "
          : "Supabase'de HEREBEE tabloları bulunamadı. "}
        Proje klasöründeki{" "}
        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-sm">supabase/schema.sql</code>{" "}
        dosyasının tamamını Supabase &gt; SQL Editor&apos;de çalıştır, sonra sayfayı yenile.
      </p>
      <p className="mt-3 font-mono text-xs text-foreground/50">Hata: {message}</p>
    </div>
  );
}
