import CourseForm from "@/components/CourseForm";

export default function NewCoursePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 font-heading text-3xl font-bold text-navy">Yeni ders ekle</h1>
      <CourseForm />
    </div>
  );
}