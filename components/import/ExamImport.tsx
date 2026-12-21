"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  BellRing,
  Camera,
  Crop,
  FileSpreadsheet,
  FileText,
  ImageIcon,
  Info,
  RotateCcw,
  RotateCw,
  SearchX,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { saveImportedExams, type ExamImportResult } from "@/app/panel/program/takvim/actions";
import type { ExamCandidate, ExamCourse, ExamKind, ExamParse } from "@/lib/import/exams";
import type { CropRect } from "@/lib/import/image";
import { ICON } from "@/lib/ui";
import BeeMascot from "../BeeMascot";
import CropSelect from "./CropSelect";

type Phase = "pick" | "working" | "review" | "done";
type Row = ExamCandidate & { id: number; on: boolean };

const ACCEPT = "image/*,.pdf,application/pdf,.xlsx,.xls,.ods,.csv";
const KINDS: { id: ExamKind; label: string }[] = [
  { id: "vize", label: "Vize" },
  { id: "final", label: "Final" },
  { id: "butunleme", label: "Bütünleme" },
  { id: "quiz", label: "Quiz" },
];
const HOW: Record<ExamCandidate["how"], string> = {
  satir: "aynı satırdan",
  sutun: "sütun başlığından",
  blok: "üstteki tarih bloğundan",
  yok: "",
};

/** Final / bütünleme dönemi mi? (türü dosyada yazmıyorsa varsayılan) */
function defaultKind(today: string): ExamKind {
  const md = today.slice(5);
  return md >= "12-15" || md <= "02-10" || (md >= "05-20" && md <= "07-10") ? "final" : "vize";
}

export default function ExamImport({
  courses,
  today,
  shareLabel,
}: {
  courses: ExamCourse[];
  today: string;
  /** "YBS · 3. sınıf": okul bilgileri tamamsa sınıfla paylaşılabilir */
  shareLabel: string | null;
}) {
  const [phase, setPhase] = useState<Phase>("pick");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [cropMode, setCropMode] = useState(false);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [stage, setStage] = useState("");
  const [ratio, setRatio] = useState<number | null>(null);
  const [parsed, setParsed] = useState<ExamParse | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [kind, setKind] = useState<ExamKind>(defaultKind(today));
  const [kindFromFile, setKindFromFile] = useState(false);
  const [share, setShare] = useState(!!shareLabel);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<NonNullable<ExamImportResult["ok"]> | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function choose(f: File | undefined) {
    if (!f) return;
    if (f.size > 15 * 1024 * 1024) {
      setError("Dosya 15 MB'tan büyük. Daha küçük bir görsel veya PDF dene.");
      return;
    }
    setError(null);
    setRotation(0);
    setCrop(null);
    setCropMode(false);
    setFile(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
  }

  async function start() {
    if (!file) return;
    setPhase("working");
    setError(null);
    setStage("Hazırlanıyor");
    setRatio(null);
    try {
      const [{ readExamFile }, { parseExams }] = await Promise.all([
        import("@/lib/import/exam-reader"),
        import("@/lib/import/exams"),
      ]);
      const { pages } = await readExamFile(file, {
        rotation,
        crop: preview && crop ? crop : null,
        onProgress: (s, r) => {
          setStage(s);
          setRatio(r);
        },
      });
      setStage("Derslerin aranıyor");
      const res = parseExams(pages, courses, today);
      // Her ders için yaklaşan ilk sınav seçili gelir; geçmiş tarihler seçilmez
      const picked = new Set<string>();
      setRows(
        res.candidates.map((c, i) => {
          const on = !!c.date && c.date >= today && !picked.has(c.course);
          if (on) picked.add(c.course);
          return { ...c, id: i, on };
        }),
      );
      setParsed(res);
      if (res.kind) setKind(res.kind);
      setKindFromFile(!!res.kind);
      setPhase("review");
    } catch (e) {
      console.error(e);
      setError((e as Error).message || "Dosya okunamadı.");
      setPhase("pick");
    }
  }

  function update(id: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function save() {
    const chosen = rows.filter((r) => r.on);
    setSaving(true);
    setError(null);
    const res = await saveImportedExams(
      chosen.map((r) => ({ course: r.course, date: r.date ?? "", time: r.time || null, place: r.place || null })),
      { kind, share: share && !!shareLabel },
    );
    setSaving(false);
    if (res.error) {
      setError(res.error);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSaved(res.ok!);
    setPhase("done");
  }

  function restart() {
    setPhase("pick");
    setFile(null);
    setPreview(null);
    setCrop(null);
    setCropMode(false);
    setParsed(null);
    setRows([]);
    setSaved(null);
    setError(null);
  }

  if (phase === "done" && saved) {
    return (
      <section className="card mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center">
        <BeeMascot mood="party" size={140} />
        <h2 className="mt-4 font-display text-2xl font-bold text-ink">
          {saved.added ? `${saved.added} sınav takvimine eklendi` : "Yeni sınav eklenmedi"}
        </h2>
        <p className="mt-2 text-muted">
          {saved.skipped > 0 ? `Zaten takviminde olan ${saved.skipped} sınav atlandı. ` : ""}
          Her sınavdan önceki akşam ve o sabah hatırlatırım.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/panel/program/takvim" className="btn btn-primary">
            Takvime git
          </Link>
          <button onClick={restart} className="btn btn-secondary">
            Başka dosya oku
          </button>
        </div>
      </section>
    );
  }

  const chosen = rows.filter((r) => r.on);
  const invalid = chosen.find((r) => !r.date || r.date < today);

  return (
    <div className="space-y-6">
      {error && (
        <p className="alert alert-miss" role="alert">
          <Info size={16} {...ICON} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      {phase === "working" && (
        <section className="card mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center" aria-live="polite">
          <BeeMascot mood="cool" size={110} />
          <h2 className="mt-4 font-display text-xl font-bold text-ink">{stage}</h2>
          <div className="mt-5 h-2 w-full max-w-sm overflow-hidden rounded-full bg-tint/[0.06]">
            {ratio === null ? (
              <div className="h-full w-full animate-pulse rounded-full bg-bee-300" />
            ) : (
              <div
                className="h-full rounded-full bg-bee-600 transition-all"
                style={{ width: `${Math.round(ratio * 100)}%` }}
              />
            )}
          </div>
          <p className="mt-3 text-sm text-muted">
            {ratio !== null ? `%${Math.round(ratio * 100)} · ` : ""}İşlem cihazında yapılıyor, dosyan hiçbir yere
            gönderilmiyor.
          </p>
        </section>
      )}

      {phase === "review" && parsed && (
        <>
          <section className="card card-pad">
            <div className="flex items-start gap-3">
              <BeeMascot mood={rows.length ? "happy" : "worried"} size={64} animated={false} className="shrink-0" />
              <div className="min-w-0">
                <h2 className="h-card">
                  {rows.length
                    ? `${new Set(rows.map((r) => r.course)).size} dersinin sınavını buldum`
                    : "Bu dosyada derslerini bulamadım"}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {rows.length
                    ? "Tarih, saat ve dersliği kontrol et; yanlışsa düzelt. Onaylamadan hiçbir şey kaydedilmez."
                    : parsed.datesFound
                      ? "Dosyada tarih var ama ders adların ya da kodların geçmiyor. Kendi bölümünün programı mı?"
                      : "Dosyada tarih de okuyamadım. Daha net bir ekran görüntüsü, PDF veya Excel dene."}
                </p>
              </div>
            </div>

            {rows.length > 0 && (
              <div className="mt-5">
                <p className="label">Sınav türü</p>
                <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Sınav türü">
                  {KINDS.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      role="radio"
                      aria-checked={kind === k.id}
                      onClick={() => setKind(k.id)}
                      className={kind === k.id ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-subtle">
                  {kindFromFile ? "Dosyanın başlığından seçildi." : "Dosyada türü bulamadım, tarihe göre seçtim."}
                </p>
              </div>
            )}
          </section>

          {rows.length > 0 && (
            <section className="card overflow-hidden">
              <ul className="divide-y divide-line">
                {rows.map((r) => {
                  const past = !!r.date && r.date < today;
                  return (
                    <li key={r.id} className={`px-5 py-4 ${r.on ? "" : "opacity-70"}`}>
                      <label className="flex cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          className="mt-1 size-4 accent-[var(--color-bee-600)]"
                          checked={r.on}
                          onChange={(e) => update(r.id, { on: e.target.checked })}
                        />
                        <span className="min-w-0">
                          <span className="block font-semibold text-ink">{r.course}</span>
                          <span className="block truncate text-xs text-subtle" title={r.source}>
                            {r.how !== "yok" ? `Tarih ${HOW[r.how]}: ` : "Tarih bulunamadı: "}
                            {r.source}
                          </span>
                        </span>
                      </label>
                      <div className="mt-3 grid grid-cols-2 gap-2 pl-7 sm:grid-cols-[10rem_8rem_minmax(0,1fr)]">
                        <input
                          type="date"
                          className="input min-w-0"
                          aria-label={`${r.course} tarihi`}
                          value={r.date ?? ""}
                          min={today}
                          onChange={(e) => update(r.id, { date: e.target.value || null, on: !!e.target.value })}
                        />
                        <input
                          type="time"
                          className="input min-w-0"
                          aria-label={`${r.course} saati`}
                          value={r.time ?? ""}
                          onChange={(e) => update(r.id, { time: e.target.value || null })}
                        />
                        <input
                          className="input col-span-2 min-w-0 sm:col-span-1"
                          aria-label={`${r.course} dersliği`}
                          placeholder="Derslik (isteğe bağlı)"
                          maxLength={120}
                          value={r.place ?? ""}
                          onChange={(e) => update(r.id, { place: e.target.value || null })}
                        />
                      </div>
                      {past && r.on && <p className="mt-2 pl-7 text-xs font-semibold text-miss">Bu tarih geçmiş.</p>}
                      {!r.date && r.on && <p className="mt-2 pl-7 text-xs font-semibold text-miss">Tarihi seç.</p>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {parsed.missing.length > 0 && (
            <section className="alert alert-info">
              <SearchX size={16} {...ICON} className="mt-0.5 shrink-0" />
              <span>
                <b className="font-semibold">Dosyada bulamadıklarım:</b> {parsed.missing.join(", ")}. Bu programda yoksa
                sorun değil; varsa takvimden elle ekleyebilirsin.
              </span>
            </section>
          )}

          <section className="card card-pad space-y-4">
            {shareLabel && rows.length > 0 && (
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--color-bee-600)]"
                  checked={share}
                  onChange={(e) => setShare(e.target.checked)}
                />
                <span>
                  <b className="font-semibold text-ink">Sınıfımla paylaş ({shareLabel})</b>
                  <span className="block text-muted">Sınıf arkadaşların bu tarihleri tek dokunuşla ekleyebilir.</span>
                </span>
              </label>
            )}
            <p className="flex items-start gap-2 text-sm text-muted">
              <BellRing size={16} {...ICON} className="mt-0.5 shrink-0 text-bee-600" />
              Her sınavdan önceki akşam ve o sabah bildirim gelir (bildirimlerin açıksa).
            </p>
            <div className="flex flex-wrap gap-2">
              {rows.length > 0 && (
                <button
                  onClick={save}
                  disabled={saving || chosen.length === 0 || !!invalid}
                  className="btn btn-primary btn-lg"
                >
                  {saving ? "Ekleniyor..." : chosen.length ? `${chosen.length} sınavı takvime ekle` : "Sınav seç"}
                </button>
              )}
              <button onClick={restart} className="btn btn-secondary btn-lg">
                Başka dosya oku
              </button>
            </div>
          </section>
        </>
      )}

      {phase === "pick" && (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="card card-pad">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                choose(e.dataTransfer.files?.[0]);
              }}
              className="flex flex-col items-center justify-center rounded-[18px] border-2 border-dashed border-line-strong bg-background/60 px-6 py-10 text-center"
            >
              {file ? (
                <>
                  {preview && cropMode ? (
                    <CropSelect file={file} rotation={rotation} value={crop} onChange={setCrop} />
                  ) : preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview}
                      alt="Seçilen görsel"
                      className="max-h-72 rounded-lg border border-line object-contain"
                      style={{ transform: `rotate(${rotation}deg)` }}
                    />
                  ) : (
                    <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-bee-50 text-bee-600 dark:text-bee-700">
                      {/\.(xlsx|xls|ods|csv)$/i.test(file.name) ? (
                        <FileSpreadsheet size={26} {...ICON} />
                      ) : (
                        <FileText size={26} {...ICON} />
                      )}
                    </span>
                  )}
                  <p className="mt-4 max-w-full truncate font-semibold text-ink">{file.name}</p>
                  {preview && (
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-1">
                      <button
                        onClick={() => {
                          setRotation((r) => r - 90);
                          setCrop(null);
                        }}
                        className="btn btn-secondary btn-sm w-8 px-0"
                        aria-label="Sola döndür"
                      >
                        <RotateCcw size={15} {...ICON} />
                      </button>
                      <button
                        onClick={() => {
                          setRotation((r) => r + 90);
                          setCrop(null);
                        }}
                        className="btn btn-secondary btn-sm w-8 px-0"
                        aria-label="Sağa döndür"
                      >
                        <RotateCw size={15} {...ICON} />
                      </button>
                      <button
                        onClick={() => {
                          setCropMode((m) => !m);
                          if (cropMode) setCrop(null);
                        }}
                        className={`btn btn-sm ml-1 ${cropMode ? "btn-primary" : "btn-secondary"}`}
                        aria-pressed={cropMode}
                      >
                        <Crop size={15} {...ICON} />
                        {cropMode ? "Alanı kaldır" : "Alan seç"}
                      </button>
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    <button onClick={start} className="btn btn-primary btn-lg">
                      Sınav programını oku
                    </button>
                    <button onClick={restart} className="btn btn-ghost btn-lg">
                      Vazgeç
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-bee-50 text-bee-600 dark:text-bee-700">
                    <Upload size={26} {...ICON} />
                  </span>
                  <p className="mt-4 font-display text-lg font-bold text-ink">Sınav programını yükle</p>
                  <p className="mt-1 max-w-sm text-sm text-muted">
                    Bölümün yayımladığı vize, final ya da bütünleme programı: ekran görüntüsü, fotoğraf, PDF veya Excel.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    <button onClick={() => fileInput.current?.click()} className="btn btn-primary">
                      <ImageIcon size={16} {...ICON} />
                      Dosya seç
                    </button>
                    <button onClick={() => cameraInput.current?.click()} className="btn btn-secondary">
                      <Camera size={16} {...ICON} />
                      Fotoğraf çek
                    </button>
                  </div>
                  <p className="mt-4 text-xs text-subtle">JPG, PNG, PDF, XLSX · en fazla 15 MB</p>
                </>
              )}
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPT}
                className="sr-only"
                onChange={(e) => {
                  choose(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <input
                ref={cameraInput}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  choose(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
          </section>

          <aside className="card card-pad h-fit">
            <h2 className="h-card inline-flex items-center gap-2">
              <ShieldCheck size={18} {...ICON} className="text-ok" />
              Nasıl çalışır?
            </h2>
            <ol className="mt-3 space-y-2.5 text-sm text-muted">
              <li>
                <b className="font-semibold text-ink">1. Okuma:</b> Yazılar cihazında okunur (görselde OCR, PDF&apos;te
                metin katmanı, Excel&apos;de hücreler).
              </li>
              <li>
                <b className="font-semibold text-ink">2. Eşleştirme:</b> Programındaki {courses.length} dersin adı ve
                kodu aranır; tarih, saat ve derslik aynı satırdan ya da tablo başlığından kurallarla alınır.
              </li>
              <li>
                <b className="font-semibold text-ink">3. Onay ve hatırlatma:</b> Sen onaylarsın; sınavdan önceki akşam
                ve o sabah hatırlatırım.
              </li>
            </ol>
            <p className="mt-4 rounded-lg bg-tint/[0.03] px-3 py-2 text-xs text-muted">
              Yapay zekâ kullanılmaz ve dosyan sunucuya yüklenmez. Bulamadığım tarihi uydurmam, sana sorarım.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
