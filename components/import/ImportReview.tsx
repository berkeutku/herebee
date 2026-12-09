"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CalendarX, Check, CircleAlert, FileText, Image as ImageIcon, ListChecks, Plus, ScanText, Table2, Trash2 } from "lucide-react";
import type { ImportCourse } from "@/app/panel/program/aktar/actions";
import { courseKey, findConflicts, type FieldState, type ParsedCourse } from "@/lib/import/core";
import type { ImportOutput } from "@/lib/import/pipeline";
import { WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/time";
import { ICON } from "@/lib/ui";

export type ExistingCourse = { id: string; name: string; slots: { weekday: number; start: string; end: string }[] };

type EditSlot = {
  id: string;
  weekday: number | null;
  start: string;
  end: string;
  room: string;
  state: { weekday: FieldState; start: FieldState; end: FieldState; room: FieldState };
  notes: string[];
  include: boolean;
  duplicate: boolean;
};
type EditCourse = {
  id: string;
  include: boolean;
  name: string;
  nameState: FieldState;
  code: string;
  instructor: string;
  absence_limit: number;
  existingId: string | null;
  slots: EditSlot[];
};

const METHOD_LABEL: Record<string, string> = {
  "tablo-cizgileri": "Kenarlıklı tablo (hücre çizgileri)",
  "tablo-hizalama": "Kenarlıksız tablo (gün ve saat hizası)",
  liste: "Satır satır liste",
  "excel-tablo": "Excel tablosu",
  "excel-liste": "Excel listesi (başlıklı sütunlar)",
  "sinif-sutunlu": "Bölüm programı (sınıf sütunları)",
};

let uid = 0;
const nid = () => `x${++uid}`;
const sk = (w: number | null, s: string, e: string) => `${w}|${s}|${e}`;

function toEdit(parsed: ParsedCourse[], existing: ExistingCourse[]): EditCourse[] {
  return parsed.map((p) => {
    const match = existing.find((e) => courseKey(e.name) === courseKey(p.name));
    const have = new Set((match?.slots ?? []).map((s) => sk(s.weekday, s.start, s.end)));
    const slots: EditSlot[] = p.slots.map((s) => {
      const duplicate = !!match && have.has(sk(s.weekday, s.start ?? "", s.end ?? ""));
      return {
        id: nid(),
        weekday: s.weekday,
        start: s.start ?? "",
        end: s.end ?? "",
        room: s.room ?? "",
        state: { ...s.state },
        notes: s.notes,
        include: !duplicate,
        duplicate,
      };
    });
    return {
      id: nid(),
      include: slots.some((s) => s.include),
      name: p.name,
      nameState: p.nameState,
      code: p.code ?? "",
      instructor: p.instructor ?? "",
      absence_limit: 4,
      existingId: match?.id ?? null,
      slots,
    };
  });
}

const stateCls = (s: FieldState) =>
  s === "missing" ? "border-miss/50 bg-miss-soft/60 placeholder:text-miss/70" : s === "check" ? "border-honey-500/70 bg-honey-50" : "";

function Quality({ value }: { value: number | null }) {
  if (value === null) return <span className="badge badge-neutral">Gerekmedi</span>;
  if (value >= 80) return <span className="badge badge-ok">İyi · %{value}</span>;
  if (value >= 60) return <span className="badge badge-warn">Orta · %{value}</span>;
  return <span className="badge badge-miss">Zayıf · %{value}</span>;
}

export default function ImportReview({
  output,
  existing,
  saving,
  shareLabel,
  onSave,
  onRestart,
}: {
  output: ImportOutput;
  existing: ExistingCourse[];
  saving: boolean;
  shareLabel: string | null;
  onSave: (courses: ImportCourse[], share: boolean) => void;
  onRestart: () => void;
}) {
  const [courses, setCourses] = useState<EditCourse[]>(() => toEdit(output.result.courses, existing));
  const [tab, setTab] = useState<"dersler" | "metin" | "gorsel">("dersler");
  const [share, setShare] = useState(true);
  const { ocr, result } = output;

  const patchCourse = (id: string, patch: Partial<EditCourse>) =>
    setCourses((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const patchSlot = (cid: string, sid: string, patch: Partial<EditSlot>, field?: keyof EditSlot["state"]) =>
    setCourses((cs) =>
      cs.map((c) =>
        c.id !== cid
          ? c
          : {
              ...c,
              slots: c.slots.map((s) =>
                s.id !== sid ? s : { ...s, ...patch, state: field ? { ...s.state, [field]: "ok" } : s.state },
              ),
            },
      ),
    );

  // Çakışmalar: seçilen saatler + kayıtlı dersler
  const conflicts = useMemo(() => {
    const items = [
      ...courses
        .filter((c) => c.include)
        .flatMap((c) =>
          c.slots
            .filter((s) => s.include && s.weekday && s.start && s.end && s.end > s.start)
            .map((s) => ({ weekday: s.weekday!, start: s.start, end: s.end, label: c.name || "Adsız ders", id: s.id })),
        ),
      ...existing.flatMap((e) =>
        e.slots.map((s) => ({ ...s, label: `${e.name} (kayıtlı)`, id: `db-${e.id}-${s.weekday}-${s.start}` })),
      ),
    ];
    const map = new Map<string, string[]>();
    for (const [a, b] of findConflicts(items)) {
      const ia = (a as (typeof items)[number]).id;
      const ib = (b as (typeof items)[number]).id;
      if (a.label === b.label) continue;
      map.set(ia, [...(map.get(ia) ?? []), b.label]);
      map.set(ib, [...(map.get(ib) ?? []), a.label]);
    }
    return map;
  }, [courses, existing]);

  // Eksik alanlar
  const problems = useMemo(() => {
    const list: string[] = [];
    for (const c of courses) {
      if (!c.include) continue;
      const label = c.name.trim() || "Adı okunamayan ders";
      if (!c.name.trim()) list.push(`${label}: ders adını yaz.`);
      const inc = c.slots.filter((s) => s.include);
      if (inc.length === 0) list.push(`${label}: en az bir saat seç.`);
      for (const s of inc) {
        if (!s.weekday) list.push(`${label}: gün seç.`);
        if (!s.start || !s.end) list.push(`${label}: başlangıç ve bitiş saatini gir.`);
        else if (s.end <= s.start) list.push(`${label}: bitiş, başlangıçtan sonra olmalı.`);
      }
    }
    return [...new Set(list)];
  }, [courses]);

  const selected = courses.filter((c) => c.include);
  const slotCount = selected.reduce((n, c) => n + c.slots.filter((s) => s.include).length, 0);
  const toCheck = courses.reduce(
    (n, c) =>
      n +
      (c.nameState !== "ok" ? 1 : 0) +
      c.slots.reduce((m, s) => m + Object.values(s.state).filter((v) => v === "check").length, 0),
    0,
  );

  function save() {
    onSave(
      selected.map((c) => ({
        name: c.name.trim(),
        code: c.code.trim() || null,
        instructor: c.instructor.trim() || null,
        absence_limit: c.absence_limit,
        existingId: c.existingId,
        slots: c.slots
          .filter((s) => s.include)
          .map((s) => ({ weekday: s.weekday!, start: s.start, end: s.end, room: s.room.trim() || null })),
      })),
      !!shareLabel && share,
    );
  }

  return (
    <div className="space-y-6 pb-28">
      {/* İki ayrı değerlendirme: OCR ve tablo eşleştirme */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="card card-pad">
          <div className="flex items-center justify-between gap-3">
            <h2 className="h-card inline-flex items-center gap-2">
              <ScanText size={18} {...ICON} className="text-bee-700" />
              Metin okuma
            </h2>
            <Quality value={ocr.avgConf} />
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Yöntem</dt>
              <dd className="font-medium text-ink">
                {ocr.engine === "tesseract" ? "OCR (Tesseract, Türkçe)" : ocr.engine === "pdf-metin" ? "PDF metin katmanı" : "Excel hücreleri"}
              </dd>
            </div>
            {ocr.engine !== "excel" && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Okunan kelime</dt>
                <dd className="font-medium text-ink">
                  {ocr.words}
                  {ocr.lowConfWords > 0 && <span className="text-honey-700"> · {ocr.lowConfWords} belirsiz</span>}
                </dd>
              </div>
            )}
          </dl>
          {ocr.steps.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-muted">
              {ocr.steps.map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <Check size={12} strokeWidth={2.5} className="shrink-0 text-ok" />
                  {s}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card card-pad">
          <div className="flex items-center justify-between gap-3">
            <h2 className="h-card inline-flex items-center gap-2">
              <Table2 size={18} {...ICON} className="text-bee-700" />
              Tablo eşleştirme
            </h2>
            <span className={`badge ${result.courses.length ? "badge-primary" : "badge-miss"}`}>{result.courses.length} ders bulundu</span>
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Düzen</dt>
              <dd className="text-right font-medium text-ink">{METHOD_LABEL[result.method] ?? result.method}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Bulunan günler</dt>
              <dd className="text-right font-medium text-ink">
                {result.match.daysFound.length ? result.match.daysFound.map((d) => WEEKDAYS_SHORT[d - 1]).join(", ") : "–"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Saat satırı / okunan hücre</dt>
              <dd className="font-medium text-ink">
                {result.match.timeRows} / {result.match.cellsRead}
                {result.match.cellsUnclear > 0 && <span className="text-honey-700"> · {result.match.cellsUnclear} çözülemedi</span>}
              </dd>
            </div>
          </dl>
          {result.warnings.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-honey-700">
              {result.warnings.map((w) => (
                <li key={w} className="flex items-start gap-1.5">
                  <AlertTriangle size={12} {...ICON} className="mt-0.5 shrink-0" />
                  {w}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {toCheck > 0 && (
        <p className="alert alert-warn">
          <CircleAlert size={16} {...ICON} className="mt-0.5 shrink-0" />
          <span>
            <b className="font-semibold">{toCheck} alan</b> net okunamadı ve sarıyla işaretlendi. Kırmızı alanlar hiç okunamadı; onları sen doldur.
            Emin olmadığımız bilgiyi tahmin etmiyoruz.
          </span>
        </p>
      )}

      {/* Sekmeler */}
      <div className="flex gap-1 border-b border-line">
        {[
          { k: "dersler" as const, label: `Dersler (${courses.length})`, Icon: ListChecks },
          { k: "metin" as const, label: "Okunan metin", Icon: FileText },
          ...(output.previews.length ? [{ k: "gorsel" as const, label: "İşlenen görüntü", Icon: ImageIcon }] : []),
        ].map(({ k, label, Icon }) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
              tab === k ? "border-bee-600 text-bee-700" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            <Icon size={15} {...ICON} />
            {label}
          </button>
        ))}
      </div>

      {tab === "metin" && (
        <pre className="card card-pad max-h-[480px] overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap text-ink">
          {output.rawText || "Metin okunamadı."}
        </pre>
      )}

      {tab === "gorsel" && (
        <div className="space-y-4">
          {output.previews.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} alt={`İşlenen görüntü ${i + 1}`} className="card w-full" />
          ))}
        </div>
      )}

      {tab === "dersler" && (
        <div className="space-y-4">
          {courses.length === 0 && (
            <div className="card card-pad text-center">
              <p className="font-semibold text-ink">Programdan ders çıkaramadık.</p>
              <p className="mt-1 text-sm text-muted">
                Daha net bir görsel dene, ya da &quot;Okunan metin&quot; sekmesine bakıp dersleri elle ekle.
              </p>
            </div>
          )}

          {courses.map((c) => {
            const match = existing.find((e) => e.id === c.existingId);
            return (
              <section key={c.id} className={`card overflow-hidden transition ${c.include ? "" : "opacity-60"}`}>
                <div className="flex flex-wrap items-start gap-3 border-b border-line p-4">
                  <label className="mt-2.5 flex items-center">
                    <input
                      type="checkbox"
                      checked={c.include}
                      onChange={(e) => patchCourse(c.id, { include: e.target.checked })}
                      className="h-4 w-4 accent-bee-600"
                      aria-label="Bu dersi aktar"
                    />
                  </label>
                  <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[2fr_1fr]">
                    <label className="block">
                      <span className="label text-xs">Ders adı</span>
                      <input
                        value={c.name}
                        onChange={(e) => patchCourse(c.id, { name: e.target.value, nameState: "ok" })}
                        placeholder="Okunamadı, yaz"
                        className={`input h-10 text-sm font-semibold ${stateCls(c.name ? c.nameState : "missing")}`}
                      />
                    </label>
                    <label className="block">
                      <span className="label text-xs">Ders kodu</span>
                      <input value={c.code} onChange={(e) => patchCourse(c.id, { code: e.target.value })} className="input h-10 text-sm" />
                    </label>
                    <label className="block">
                      <span className="label text-xs">Öğretim elemanı</span>
                      <input
                        value={c.instructor}
                        onChange={(e) => patchCourse(c.id, { instructor: e.target.value })}
                        placeholder="Okunmadı"
                        className="input h-10 text-sm"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="label text-xs">Devamsızlık hakkı</span>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={c.absence_limit}
                          onChange={(e) => patchCourse(c.id, { absence_limit: Math.max(0, Math.min(200, Number(e.target.value) || 0)) })}
                          className="input h-10 text-sm"
                        />
                      </label>
                      <label className="block">
                        <span className="label text-xs">Kayıt</span>
                        <select
                          value={c.existingId ?? ""}
                          onChange={(e) => patchCourse(c.id, { existingId: e.target.value || null })}
                          className="input h-10 text-sm"
                        >
                          <option value="">Yeni ders</option>
                          {existing.map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.name} (mevcut)
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                </div>
                {match && (
                  <p className="border-b border-line bg-bee-50/60 px-4 py-2 text-xs text-bee-800">
                    Bu ders zaten programında var. Yalnızca yeni saatler eklenecek; devamsızlık hakkı değişmez.
                  </p>
                )}

                <ul className="divide-y divide-line">
                  {c.slots.map((s) => {
                    const conf = conflicts.get(s.id);
                    return (
                      <li key={s.id} className={`p-4 ${s.include ? "" : "bg-tint/[0.02]"}`}>
                        <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[auto_1.3fr_1fr_1fr_1.2fr_auto]">
                          <label className="col-span-2 flex items-center gap-2 text-xs font-medium text-muted sm:col-span-1 sm:mb-3">
                            <input
                              type="checkbox"
                              checked={s.include}
                              onChange={(e) => patchSlot(c.id, s.id, { include: e.target.checked })}
                              className="h-4 w-4 accent-bee-600"
                            />
                            <span className="sm:sr-only">Bu saati ekle</span>
                          </label>
                          <label className="col-span-2 block sm:col-span-1">
                            <span className="label text-xs">Gün</span>
                            <select
                              value={s.weekday ?? ""}
                              onChange={(e) => patchSlot(c.id, s.id, { weekday: Number(e.target.value) || null }, "weekday")}
                              className={`input h-10 text-sm ${stateCls(s.weekday ? s.state.weekday : "missing")}`}
                            >
                              <option value="">Okunamadı, seç</option>
                              {WEEKDAYS.map((d, i) => (
                                <option key={d} value={i + 1}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="block">
                            <span className="label text-xs">Başlangıç</span>
                            <input
                              type="time"
                              value={s.start}
                              onChange={(e) => patchSlot(c.id, s.id, { start: e.target.value }, "start")}
                              className={`input h-10 text-sm ${stateCls(s.start ? s.state.start : "missing")}`}
                            />
                          </label>
                          <label className="block">
                            <span className="label text-xs">Bitiş</span>
                            <input
                              type="time"
                              value={s.end}
                              onChange={(e) => patchSlot(c.id, s.id, { end: e.target.value }, "end")}
                              className={`input h-10 text-sm ${stateCls(s.end ? s.state.end : "missing")}`}
                            />
                          </label>
                          <label className="col-span-2 block sm:col-span-1">
                            <span className="label text-xs">Derslik</span>
                            <input
                              value={s.room}
                              onChange={(e) => patchSlot(c.id, s.id, { room: e.target.value }, "room")}
                              placeholder="Okunmadı"
                              className={`input h-10 text-sm ${s.room ? stateCls(s.state.room) : ""}`}
                            />
                          </label>
                          <button
                            onClick={() => patchCourse(c.id, { slots: c.slots.filter((x) => x.id !== s.id) })}
                            className="btn btn-ghost col-span-2 h-10 text-miss hover:bg-miss-soft hover:text-miss sm:col-span-1 sm:w-10 sm:px-0"
                            aria-label="Bu saati sil"
                          >
                            <Trash2 size={16} {...ICON} />
                            <span className="sm:sr-only">Bu saati sil</span>
                          </button>
                        </div>
                        {(s.duplicate || conf || s.notes.length > 0) && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {s.duplicate && <span className="badge badge-neutral">Zaten kayıtlı, eklenmeyecek</span>}
                            {conf && (
                              <span className="badge badge-miss">
                                <CalendarX size={12} {...ICON} />
                                Çakışma: {[...new Set(conf)].join(", ")}
                              </span>
                            )}
                            {s.notes.map((n) => (
                              <span key={n} className="badge badge-warn h-auto py-1 whitespace-normal">
                                {n}
                              </span>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="border-t border-line px-4 py-2.5">
                  <button
                    onClick={() =>
                      patchCourse(c.id, {
                        slots: [
                          ...c.slots,
                          {
                            id: nid(),
                            weekday: null,
                            start: "",
                            end: "",
                            room: "",
                            state: { weekday: "ok", start: "ok", end: "ok", room: "ok" },
                            notes: [],
                            include: true,
                            duplicate: false,
                          },
                        ],
                      })
                    }
                    className="btn btn-ghost btn-sm"
                  >
                    <Plus size={14} {...ICON} />
                    Saat ekle
                  </button>
                </div>
              </section>
            );
          })}

          <button
            onClick={() =>
              setCourses((cs) => [
                ...cs,
                {
                  id: nid(),
                  include: true,
                  name: "",
                  nameState: "ok",
                  code: "",
                  instructor: "",
                  absence_limit: 4,
                  existingId: null,
                  slots: [
                    {
                      id: nid(),
                      weekday: null,
                      start: "",
                      end: "",
                      room: "",
                      state: { weekday: "ok", start: "ok", end: "ok", room: "ok" },
                      notes: [],
                      include: true,
                      duplicate: false,
                    },
                  ],
                },
              ])
            }
            className="btn btn-secondary w-full border-dashed"
          >
            <Plus size={16} {...ICON} />
            Eksik bir dersi elle ekle
          </button>
        </div>
      )}

      {/* Onay çubuğu */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-surface/95 backdrop-blur lg:bottom-0 lg:left-60">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <div className="min-w-0 text-sm">
            {shareLabel && (
              <label className="mb-1 flex items-center gap-2 text-[13px] text-muted">
                <input
                  type="checkbox"
                  checked={share}
                  onChange={(e) => setShare(e.target.checked)}
                  className="size-4 accent-bee-600"
                />
                <span className="truncate">
                  Sınıf arkadaşlarımla paylaş <span className="text-subtle">({shareLabel}, adın görünmez)</span>
                </span>
              </label>
            )}
            {problems.length > 0 ? (
              <p className="truncate font-medium text-miss" title={problems.join("\n")}>
                {problems.length} eksik alan var: {problems[0]}
              </p>
            ) : (
              <p className="text-muted">
                <b className="font-semibold text-ink">{selected.length} ders</b>, {slotCount} ders saati kaydedilecek
                {conflicts.size > 0 && <span className="text-miss"> · çakışmaları kontrol et</span>}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={onRestart} className="btn btn-ghost">
              Baştan başla
            </button>
            <button onClick={save} disabled={saving || problems.length > 0 || slotCount === 0} className="btn btn-primary">
              {saving ? "Kaydediliyor..." : "Onayla ve kaydet"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
