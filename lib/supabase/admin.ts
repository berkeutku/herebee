import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

/**
 * Tüm kullanıcıların verisine erişebilen sunucu istemcisi (service role).
 * Yalnızca bildirim gönderme gibi sunucu işlerinde kullanılır, tarayıcıya asla gitmez.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY .env.local içinde tanımlı değil.");
  return createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
