"use client";

import { DEPARTMENTS, departmentLabel, GRADES } from "@/lib/departments";
import { UNIVERSITIES } from "@/lib/universities";
import ComboPicker, { type ComboOption } from "./ComboPicker";

const UNI_OPTIONS: ComboOption[] = UNIVERSITIES.map((u) => ({ value: u, label: u }));
const DEPT_OPTIONS: ComboOption[] = DEPARTMENTS.map((d) => ({
  value: departmentLabel(d),
  label: d.name,
  hint: d.level === "Ön Lisans" ? "Ön Lisans" : undefined,
}));

/** Üniversite, bölüm ve sınıf alanları (kayıt ve profil formlarında ortak). */
export default function ProfileFields({
  university,
  department,
  grade,
  inputClassName,
}: {
  university?: string;
  department?: string;
  grade?: string;
  inputClassName: string;
}) {
  return (
    <>
      <div>
        <span className="mb-1 block text-sm font-bold text-bee-800">Üniversite</span>
        <ComboPicker
          key={`uni-${university ?? ""}`}
          name="university"
          options={UNI_OPTIONS}
          defaultValue={university}
          placeholder="Üniversiteni ara, örn. Tarsus"
          inputClassName={inputClassName}
          emptyText="Eşleşen üniversite bulunamadı."
        />
      </div>

      <div>
        <span className="mb-1 block text-sm font-bold text-bee-800">Bölüm</span>
        <ComboPicker
          key={`dep-${department ?? ""}`}
          name="department"
          options={DEPT_OPTIONS}
          defaultValue={department}
          placeholder="Bölümünü ara, örn. Yönetim Bilişim"
          inputClassName={inputClassName}
          allowCustom
        />
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-bold text-bee-800">Sınıf</span>
        <select
          key={`gr-${grade ?? ""}`}
          name="grade"
          required
          defaultValue={grade ?? ""}
          className={inputClassName}
        >
          <option value="" disabled>
            Sınıfını seç
          </option>
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
