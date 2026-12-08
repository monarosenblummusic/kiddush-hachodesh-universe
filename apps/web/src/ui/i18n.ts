/** i18next with Hebrew (RTL) and English (ARCHITECTURE 10). Every user-facing string is a key. */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import he from "./locales/he.json";
import type { Lang } from "../url.ts";

export function initI18n(lang: Lang) {
  void i18n.use(initReactI18next).init({
    resources: { en: { translation: en }, he: { translation: he } },
    lng: lang,
    fallbackLng: false,
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  applyDirection(lang);
  return i18n;
}

export function applyDirection(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  document.title = i18n.t("app.title");
}

export async function setLanguage(lang: Lang): Promise<void> {
  await i18n.changeLanguage(lang);
  applyDirection(lang);
}
