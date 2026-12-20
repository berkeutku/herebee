import AuthForm from "@/components/AuthForm";
import { findInviter } from "@/lib/invite";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "Kayıt ol" };

export default async function KayitPage({ searchParams }: PageProps<"/kayit">) {
  const { ref } = await searchParams;
  // Davet bağlantısından gelindiyse davet edenin okul bilgisi formda hazır gelir
  const inviter = typeof ref === "string" && ref ? await findInviter(createAdminClient(), ref) : null;
  return (
    <AuthForm
      mode="kayit"
      invite={
        inviter ? { username: inviter.username, university: inviter.university, department: inviter.department } : null
      }
    />
  );
}
