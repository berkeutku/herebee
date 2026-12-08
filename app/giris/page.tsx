import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Giriş yap" };

export default async function GirisPage({ searchParams }: PageProps<"/giris">) {
  const { hata } = await searchParams;
  return (
    <AuthForm
      mode="giris"
      notice={hata === "onay" ? "Onay bağlantısı geçersiz ya da süresi dolmuş. Tekrar dene." : undefined}
    />
  );
}
