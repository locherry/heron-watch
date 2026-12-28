import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// import Backend from 'i18next-http-backend'
// import LanguageDetector from 'i18next-browser-languagedetector'

import mainDE from "./de/main.json";
import mainEN from "./en/main.json";
import mainES from "./es/main.json";
import mainEU from "./eu/main.json";
import mainFR from "./fr/main.json";

export const languageRessources = {
  en: { main: mainEN },
  fr: { main: mainFR },
  de: { main: mainDE },
  eu: { main: mainEU },
  es: { main: mainES },
};

// i18n.use is the documented plugin API; the named use export is a React-hook lookalike, so the rule's suggestion doesn't apply here.
// eslint-disable-next-line import/no-named-as-default-member
i18n
  // load translation using http -> see /public/locales (i.e. https://github.com/i18next/react-i18next/tree/master/example/react/public/locales)
  // learn more: https://github.com/i18next/i18next-http-backend
  // want your translations to be loaded from a professional CDN? => https://github.com/locize/react-tutorial#step-2---use-the-locize-cdn
  // .use(Backend)
  // detect user language
  // learn more: https://github.com/i18next/i18next-browser-languageDetector
  // .use(LanguageDetector)
  // pass the i18n instance to react-i18next.
  .use(initReactI18next)
  // init i18next
  // for all options read: https://www.i18next.com/overview/configuration-options
  .init({
    fallbackLng: "en",
    resources: languageRessources,
    ns: ["main"],
    defaultNS: "main",
    debug: false, // disables logging
    interpolation: {
      escapeValue: false, // React/React Native already escape output
    },
  });

export default i18n;
