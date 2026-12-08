import { departmentError, isGrade } from "./departments";
import { isUniversity } from "./universities";

export type ProfileInput = { university: string; department: string; grade: string };

/** Formdan üniversite/bölüm/sınıf okur ve kontrol eder. */
export function readProfile(formData: FormData): { value: ProfileInput; error: string | null } {
  const value = {
    university: String(formData.get("university") ?? "").trim(),
    department: String(formData.get("department") ?? "").trim().replace(/\s+/g, " "),
    grade: String(formData.get("grade") ?? "").trim(),
  };
  let error: string | null = null;
  if (!isUniversity(value.university)) error = "Bee, listeden üniversiteni seç.";
  else if (departmentError(value.department)) error = departmentError(value.department);
  else if (!isGrade(value.grade)) error = "Bee, kaçıncı sınıfsın? Seç.";
  return { value, error };
}
