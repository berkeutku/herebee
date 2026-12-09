import AuthForm from "@/components/AuthForm";
import InstallIntro from "@/components/InstallIntro";

export const metadata = { title: "Giriş yap" };

export default async function GirisPage({ searchParams }: PageProps<"/giris">) {
  const { silindi } = await searchParams;
  return (
    <>
      {!silindi && <InstallIntro />}
      <AuthForm mode="giris" notice={silindi ? "Hesabın ve tüm verilerin kalıcı olarak silindi. Görüşmek üzere, Bee." : undefined} />
    </>
  );
}
