import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/** Sunucu tarafında (sayfalar, server action'lar) kullanılan Supabase istemcisi. */
export async function createClient() {
  return makeClient();
}

/** Aynı istek içinde tek istemci: veriler, kullanıcı bilgisi beklenmeden paralel çekilebilsin. */
export const getClient = cache(() => makeClient());

async function makeClient() {
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Sayfa render edilirken çerez yazılamaz; oturumu proxy.ts yeniler.
        }
      },
    },
  });
}

/**
 * Giriş yapmış kullanıcıyı döndürür (yoksa null).
 * Aynı sayfa isteği içinde (düzen + sayfa) yalnızca bir kez Supabase'e sorulur.
 */
export const getUser = cache(async () => {
  const supabase = await getClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
});
