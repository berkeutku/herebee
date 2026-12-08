// Kullanıcı adı kuralları ve Supabase için arka plandaki adres.
// Kullanıcı e-posta görmez; Supabase hesabı her kullanıcı adı için
// "kullaniciadi@users.herebee.app" biçiminde bir iç adresle tutulur. Bu adrese hiç e-posta gönderilmez.

export const USERNAME_DOMAIN = "users.herebee.app";

export const USERNAME_RULES =
  "3-20 karakter; küçük harf (a-z), rakam, nokta veya alt çizgi. Türkçe karakter kullanma.";

export function normalizeUsername(raw: string) {
  return raw.trim().toLocaleLowerCase("tr-TR").replace(/^@/, "");
}

export function usernameError(username: string): string | null {
  if (username.length < 3) return "Kullanıcı adı en az 3 karakter olmalı.";
  if (username.length > 20) return "Kullanıcı adı en fazla 20 karakter olabilir.";
  if (/[çğıöşü]/.test(username)) return "Kullanıcı adında Türkçe karakter kullanma (ç, ğ, ı, ö, ş, ü).";
  if (!/^[a-z0-9._]+$/.test(username))
    return "Kullanıcı adında sadece harf, rakam, nokta ve alt çizgi olabilir.";
  if (/^[._]|[._]$/.test(username)) return "Kullanıcı adı nokta veya alt çizgiyle başlayıp bitemez.";
  if (/[._]{2}/.test(username)) return "Art arda iki nokta veya alt çizgi kullanma.";
  return null;
}

/** Giriş kutusuna yazılandan Supabase iç adresini üretir. */
export function loginEmail(input: string) {
  const v = input.trim();
  // Eski e-postalı hesaplar için: @ işareti ortadaysa olduğu gibi kullan
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return v.toLowerCase();
  return `${normalizeUsername(v)}@${USERNAME_DOMAIN}`;
}
