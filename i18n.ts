import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./app/public/locales/en/common.json";
import fr from "./app/public/locales/fr/common.json";

function getLocale(): string {
  // Always default to "fr" during initialization.
  // The I18nProvider will set the correct language synchronously
  // before the first render using the server-provided locale prop,
  // which avoids hydration mismatches.
  return "fr";
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      fr: { translation: fr },
    },
    lng: getLocale(),
    fallbackLng: "fr",
    interpolation: { escapeValue: false },
    initImmediate: false,
  });
}

export default i18n;
