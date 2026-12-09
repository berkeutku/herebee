import AuthForm from "@/components/AuthForm";
import InstallIntro from "@/components/InstallIntro";

export const metadata = { title: "Giriş yap" };

export default function GirisPage() {
  return (
    <>
      <InstallIntro />
      <AuthForm mode="giris" />
    </>
  );
}
