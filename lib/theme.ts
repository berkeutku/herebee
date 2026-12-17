// Gece / gündüz teması. Seçim telefonda (localStorage) saklanır; "sistem" telefonun ayarını izler.
export type ThemeChoice = "system" | "light" | "dark";

const KEY = "hb-theme";
const EVENT = "hb-theme-change";
// Durum çubuğu (theme-color) renkleri: sayfa zeminiyle aynı
const BAR = { light: "#5B36D8", dark: "#36208F" };

/** <head> içinde, sayfa çizilmeden önce çalışır: yanlış temanın bir an görünmesini (yanıp sönme) önler. */
export const THEME_BOOT = `(function(){try{var t=localStorage.getItem("${KEY}");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",d?"${BAR.dark}":"${BAR.light}")})}catch(e){}})()`;

export function readChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

function systemDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Seçimi <html> sınıfına ve durum çubuğu rengine uygular. */
export function applyTheme(choice: ThemeChoice = readChoice()) {
  const dark = choice === "dark" || (choice === "system" && systemDark());
  document.documentElement.classList.toggle("dark", dark);
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute("content", dark ? BAR.dark : BAR.light));
}

export function setChoice(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // Gizli sekmede saklanamayabilir; yine de bu oturumda uygulanır
  }
  applyTheme(choice);
  window.dispatchEvent(new Event(EVENT));
}

/** useSyncExternalStore için: seçim veya telefonun ayarı değişince haber verir. */
export function subscribeTheme(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (readChoice() === "system") applyTheme("system");
    cb();
  };
  mq.addEventListener("change", onSystem);
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onSystem);
  return () => {
    mq.removeEventListener("change", onSystem);
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onSystem);
  };
}

/** Şu an gece teması mı (sistem ayarı dahil) */
export function isDarkNow() {
  return document.documentElement.classList.contains("dark");
}
