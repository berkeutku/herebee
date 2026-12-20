// Sitenin herkese açık adresi ve iletişim bilgisi tek yerde durur.
// Destek adresi değişince yalnızca burayı güncellemek yeter.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://herebee.vercel.app").replace(/\/$/, "");
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

export const SUPPORT_EMAIL = "destek.eventra@gmail.com";

export const MAKER = {
  name: "Berke Utku",
  school: "Tarsus Üniversitesi · Yönetim Bilişim Sistemleri",
  linkedin: "https://www.linkedin.com/in/berke-utku-b0b607335",
  github: "https://github.com/berkeutku",
};
