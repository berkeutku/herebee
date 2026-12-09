// Akademik dönem: Eylül-Ocak Güz, Şubat-Haziran Bahar, Temmuz-Ağustos Yaz okulu.
// Anahtar örneği: "2026-2027-guz". Tarihler İstanbul saatine göre "YYYY-MM-DD".

export type Term = { key: string; label: string; season: "guz" | "bahar" | "yaz"; startDate: string };

export function termOf(date: string): Term {
  const [y, m] = date.split("-").map(Number);
  if (m >= 9 || m === 1) {
    const start = m === 1 ? y - 1 : y;
    return { key: `${start}-${start + 1}-guz`, label: `${start}-${start + 1} Güz`, season: "guz", startDate: `${start}-09-01` };
  }
  if (m >= 2 && m <= 6) {
    return { key: `${y - 1}-${y}-bahar`, label: `${y - 1}-${y} Bahar`, season: "bahar", startDate: `${y}-02-01` };
  }
  return { key: `${y - 1}-${y}-yaz`, label: `${y - 1}-${y} Yaz`, season: "yaz", startDate: `${y}-07-01` };
}

export function termLabel(key: string | null | undefined) {
  const m = key?.match(/^(\d{4})-(\d{4})-(guz|bahar|yaz)$/);
  if (!m) return null;
  return `${m[1]}-${m[2]} ${{ guz: "Güz", bahar: "Bahar", yaz: "Yaz" }[m[3] as "guz"]}`;
}

/** "3. sınıf" → "4. sınıf"; Hazırlık → 1. sınıf; son sınıf/YL/Doktora → null */
export function nextGrade(grade: string | null | undefined): string | null {
  if (!grade) return null;
  if (/hazırlık/i.test(grade)) return "1. sınıf";
  const m = grade.match(/^(\d)\. sınıf$/);
  if (m && Number(m[1]) < 6) return `${Number(m[1]) + 1}. sınıf`;
  return null;
}
