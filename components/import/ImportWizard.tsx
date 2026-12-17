"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Crop,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  ImageIcon,
  Info,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { saveImportedCourses, type ImportCourse, type ImportResult } from "@/app/panel/program/aktar/actions";
import type { CropRect } from "@/lib/import/image";
import type { ImportOutput } from "@/lib/import/pipeline";
import { ICON } from "@/lib/ui";
import BeeMascot from "../BeeMascot";
import CropSelect from "./CropSelect";
import ImportReview, { type ExistingCourse } from "./ImportReview";

type Phase = "pick" | "working" | "review" | "done";
const ACCEPT = "image/*,.pdf,application/pdf,.xlsx,.xls,.ods,.csv";

export default function ImportWizard({
  existing,
  profileGrade,
  shareLabel,
}: {
  existing: ExistingCourse[];
  /** "YBS · 3. sınıf": okul bilgileri tamamsa program sınıf arkadaşlarıyla paylaşılabilir */
  shareLabel: string | null;
  /** Profildeki sınıf (bölüm programlarında yalnızca bu sınıfın sütunu okunur) */
  profileGrade: number | null;
}) {
  const [phase, setPhase] = useState<Phase>("pick");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [cropMode, setCropMode] = useState(false);
  const [crop, setCrop] = useState<CropRect | null>(null);
  const [stage, setStage] = useState("");
  const [ratio, setRatio] = useState<number | null>(null);
  const [output, setOutput] = useState<ImportOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<NonNullable<ImportResult["ok"]> | null>(null);
  const [dragOver, setDragOver] = useState(false);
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
      const { importFile } = await import("@/lib/import/pipeline");
      const out = await importFile(file, {
        rotation,
        grade: profileGrade,
        crop: preview && crop ? crop : null,
        onProgress: (s, r) => {
          setStage(s);
          setRatio(r);
        },
      });
      setOutput(out);
      setPhase("review");
    } catch (e) {
      console.error(e);
      setError((e as Error).message || "Dosya işlenemedi.");
      setPhase("pick");
    }
  }

  async function pickGrade(n: number) {
    if (!output) return;
    const { analyzeForGrade } = await import("@/lib/import/pipeline");
    const needsOcr = output.lazy.length > 0;
    if (needsOcr) {
      setPhase("working");
      setStage("Seçtiğin sınıfın sütunu okunuyor");
      setRatio(null);
    }
    try {
      const result = await analyzeForGrade(output, n, (st, r) => {
        setStage(st);
        setRatio(r);
      });
      setOutput({ ...output, result });
    } catch (e) {
      setError((e as Error).message || "Sütun okunamadı.");
    }
    setPhase("review");
  }

  async function save(courses: ImportCourse[], share: boolean) {
    setSaving(true);
    setError(null);
    const res = await saveImportedCourses(courses, { share });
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
    setOutput(null);
    setFile(null);
    setPreview(null);
    setCrop(null);
    setCropMode(false);
    setSaved(null);
    setError(null);
  }

  if (phase === "done" && saved) {
    return (
      <section className="card mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center">
        <BeeMascot mood="party" size={140} />
        <h2 className="mt-4 font-display text-2xl font-bold text-ink">Programın aktarıldı</h2>
        <p className="mt-2 text-muted">
          {saved.created} yeni ders ve {saved.slotsAdded} ders saati eklendi
          {saved.skipped > 0 ? `, zaten kayıtlı olan ${saved.skipped} saat atlandı` : ""}.
        </p>
        {(saved.shared === "created" || saved.shared === "updated") && (
          <p className="mt-3 text-sm font-medium text-bee-700">
            Programın sınıf arkadaşlarınla paylaşıldı. Onlar artık tek dokunuşla ekleyebilir.
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/panel/program" className="btn btn-primary">
            Programa git
          </Link>
          <button onClick={restart} className="btn btn-secondary">
            Başka dosya aktar
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <p className="alert alert-miss" role="alert">
          <Info size={16} {...ICON} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      {phase === "review" && output?.result.grades && (
        <GradePicker
          grades={output.result.grades}
          selected={output.result.grade ?? null}
          profileGrade={profileGrade}
          onPick={pickGrade}
        />
      )}

      {phase === "review" && output && (output.result.grade !== null || !output.result.grades) && (
        <ImportReview
          key={output.result.grade ?? "tum"}
          output={output}
          existing={existing}
          saving={saving}
          // Başka bir sınıfın sütunu seçildiyse kendi sınıfınla paylaşılmaz
          shareLabel={output.result.grade == null || output.result.grade === profileGrade ? shareLabel : null}
          onSave={save}
          onRestart={restart}
        />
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
          <p className="mt-1 text-xs text-subtle">
            İlk kullanımda OCR motoru ve Türkçe dil verisi (yaklaşık 6 MB) bir kez indirilir.
          </p>
        </section>
      )}

      {phase === "pick" && (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="card card-pad">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                choose(e.dataTransfer.files?.[0]);
              }}
              className={`flex flex-col items-center justify-center rounded-[18px] border-2 border-dashed px-6 py-10 text-center transition ${
                dragOver ? "border-bee-500 bg-bee-50" : "border-line-strong bg-background/60"
              }`}
            >
              {file ? (
                <>
                  {preview && cropMode ? (
                    <CropSelect file={file} rotation={rotation} value={crop} onChange={setCrop} />
                  ) : preview ? (
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preview}
                        alt="Seçilen görsel"
                        className="max-h-72 rounded-lg border border-line object-contain transition-transform"
                        style={{ transform: `rotate(${rotation}deg)` }}
                      />
                    </div>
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
                  <p className="text-xs text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
                  {preview && (
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-1">
                      <span className="mr-1 text-xs text-muted">Yan mı çekildi?</span>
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
                  {preview && cropMode && (
                    <p className="mt-2 max-w-sm text-xs text-muted">
                      {crop
                        ? "Yalnızca seçili alan okunacak. Değiştirmek için yeniden çiz."
                        : "Parmağınla ya da fareyle sürükleyerek alan çiz. Gün, saat ve kendi sınıfının sütunu alanın içinde kalsın."}
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    <button onClick={start} className="btn btn-primary btn-lg">
                      Programı oku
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
                  <p className="mt-4 font-display text-lg font-bold text-ink">Ders programını yükle</p>
                  <p className="mt-1 max-w-sm text-sm text-muted">
                    Ekran görüntüsü, fotoğraf, PDF veya Excel. Dosyayı buraya sürükle ya da seç.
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
                  const f = e.target.files?.[0];
                  if (f && f.size > 15 * 1024 * 1024)
                    setError("Dosya 15 MB'tan büyük. Daha küçük bir görsel veya PDF dene.");
                  else choose(f);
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

          <aside className="space-y-4">
            <section className="card card-pad">
              <h2 className="h-card inline-flex items-center gap-2">
                <ShieldCheck size={18} {...ICON} className="text-ok" />
                Nasıl çalışır?
              </h2>
              <ol className="mt-3 space-y-2.5 text-sm text-muted">
                <li>
                  <b className="font-semibold text-ink">1. Okuma:</b> Görseldeki yazılar cihazında OCR ile okunur.
                  PDF&apos;te önce metin katmanı, Excel&apos;de doğrudan hücreler kullanılır.
                </li>
                <li>
                  <b className="font-semibold text-ink">2. Eşleştirme:</b> Gün, saat, ders, derslik ve öğretim elemanı
                  kendi kural tabanlı algoritmamızla eşleştirilir.
                </li>
                <li>
                  <b className="font-semibold text-ink">3. Onay:</b> Sonuçları görür, düzeltir, onaylarsın. Onaylamadan
                  hiçbir şey kaydedilmez.
                </li>
              </ol>
              <p className="mt-4 rounded-lg bg-tint/[0.03] px-3 py-2 text-xs text-muted">
                Yapay zekâ kullanılmaz ve dosyan sunucuya yüklenmez. Emin olamadığımız alanları tahmin etmeyiz, sana
                sorarız.
              </p>
            </section>
            <section className="card card-pad">
              <h2 className="h-card">Daha iyi sonuç için</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm text-muted">
                <li>Mümkünse ekran görüntüsü kullan, fotoğraftan daha net okunur.</li>
                <li>Fotoğrafı düz ve iyi ışıkta çek; tablo kadrajı doldursun.</li>
                <li>Öğrenci bilgi sisteminden PDF veya Excel indirebiliyorsan onu yükle.</li>
              </ul>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

/** Bölüm programı (tüm sınıflar tek tabloda): hangi sınıfın sütunu okunacak */
function GradePicker({
  grades,
  selected,
  profileGrade,
  onPick,
}: {
  grades: { grade: number; label: string }[];
  selected: number | null;
  profileGrade: number | null;
  onPick: (n: number) => void;
}) {
  return (
    <section className="card card-pad">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-bee-50 text-bee-700">
          <GraduationCap size={20} {...ICON} />
        </span>
        <div className="min-w-0">
          <h2 className="h-card">Bu dosyada bölümün tüm sınıfları var</h2>
          <p className="mt-1 text-sm text-muted">
            {selected !== null
              ? selected === profileGrade
                ? "Profilindeki sınıfa göre yalnızca senin sütununu okudum. Farklıysa değiştir."
                : "Seçtiğin sınıfın sütunu okundu."
              : "Hangi sınıfın derslerini alalım? Yalnızca o sütun okunur."}
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Sınıf">
        {grades.map((g) => (
          <button
            key={g.grade}
            type="button"
            role="radio"
            aria-checked={selected === g.grade}
            onClick={() => onPick(g.grade)}
            className={selected === g.grade ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}
          >
            {g.label}
          </button>
        ))}
      </div>
    </section>
  );
}
