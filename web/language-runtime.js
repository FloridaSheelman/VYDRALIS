(() => {
  "use strict";

  const catalog = Object.freeze({
    en: Object.freeze({ name: "English", nativeName: "English", direction: "ltr", intl: "en-US" }),
    ru: Object.freeze({ name: "Russian", nativeName: "Русский", direction: "ltr", intl: "ru-RU" }),
    tg: Object.freeze({ name: "Tajik", nativeName: "Тоҷикӣ", direction: "ltr", intl: "tg-TJ" }),
    es: Object.freeze({ name: "Spanish", nativeName: "Español", direction: "ltr", intl: "es-ES" }),
    fr: Object.freeze({ name: "French", nativeName: "Français", direction: "ltr", intl: "fr-FR" }),
    de: Object.freeze({ name: "German", nativeName: "Deutsch", direction: "ltr", intl: "de-DE" }),
    pt: Object.freeze({ name: "Portuguese", nativeName: "Português (Brasil)", direction: "ltr", intl: "pt-BR" }),
    zh: Object.freeze({ name: "Chinese (Simplified)", nativeName: "简体中文", direction: "ltr", intl: "zh-CN" }),
    tr: Object.freeze({ name: "Turkish", nativeName: "Türkçe", direction: "ltr", intl: "tr-TR" }),
    id: Object.freeze({ name: "Indonesian", nativeName: "Bahasa Indonesia", direction: "ltr", intl: "id-ID" }),
    ja: Object.freeze({ name: "Japanese", nativeName: "日本語", direction: "ltr", intl: "ja-JP" }),
    ko: Object.freeze({ name: "Korean", nativeName: "한국어", direction: "ltr", intl: "ko-KR" }),
    hi: Object.freeze({ name: "Hindi", nativeName: "हिन्दी", direction: "ltr", intl: "hi-IN" }),
    it: Object.freeze({ name: "Italian", nativeName: "Italiano", direction: "ltr", intl: "it-IT" }),
    nl: Object.freeze({ name: "Dutch", nativeName: "Nederlands", direction: "ltr", intl: "nl-NL" }),
    ar: Object.freeze({ name: "Arabic", nativeName: "العربية", direction: "rtl", intl: "ar-SA" }),
    he: Object.freeze({ name: "Hebrew", nativeName: "עברית", direction: "rtl", intl: "he-IL" })
  });
  const supported = Object.keys(catalog);
  const normalize = (value) => {
    const normalized = String(value || "").trim().toLowerCase().replace(/_/g, "-");
    const parts = normalized.split("-");
    const candidate = parts[0];
    if (candidate === "zh" && (parts.includes("hant") || ["tw", "hk", "mo"].includes(parts[1]))) return null;
    if (candidate === "pt" && parts.length > 1 && parts[1] !== "br") return null;
    return Object.prototype.hasOwnProperty.call(catalog, candidate) ? candidate : null;
  };
  const detect = () => {
    const preferences = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || "en"];
    for (const preference of preferences) {
      const match = normalize(preference);
      if (match) return match;
    }
    return "en";
  };
  const initial = () => normalize(localStorage.getItem("vydralis_lang")) || detect();
  const localeTag = (value) => {
    const requested = String(value || "").trim().replace(/_/g, "-");
    if (requested) {
      try {
        const canonical = Intl.getCanonicalLocales(requested)[0];
        if (canonical && canonical.includes("-")) return canonical;
        const supportedLocale = normalize(canonical || requested);
        if (supportedLocale) return catalog[supportedLocale].intl;
        if (canonical) return canonical;
      } catch {
        // Invalid BCP 47 tags fall back to a supported UI locale.
      }
    }
    return catalog[normalize(value) || "en"].intl;
  };
  const apply = (value) => {
    const locale = normalize(value) || "en";
    const direction = catalog[locale].direction;
    document.documentElement.lang = locale;
    document.documentElement.dir = direction;
    localStorage.setItem("vydralis_lang", locale);
    window.dispatchEvent(new CustomEvent("vydralis:language-change", {
      detail: { locale, direction }
    }));
    return locale;
  };
  const formatDate = (value, options = {}, locale = initial()) => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(localeTag(locale), options).format(date);
  };
  const formatNumber = (value, options = {}, locale = initial()) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return "";
    return new Intl.NumberFormat(localeTag(locale), options).format(number);
  };
  const formatCurrency = (value, currency = "USD", locale = initial()) => {
    const number = Number(value);
    if (!Number.isFinite(number) || !/^[A-Z]{3}$/.test(String(currency))) return "";
    return new Intl.NumberFormat(localeTag(locale), {
      style: "currency", currency
    }).format(number);
  };
  const formatRelativeTime = (value, unit = "day", locale = initial()) => {
    const number = Number(value);
    const allowed = new Set(["year", "quarter", "month", "week", "day", "hour", "minute", "second"]);
    if (!Number.isFinite(number) || !allowed.has(unit)) return "";
    return new Intl.RelativeTimeFormat(localeTag(locale), { numeric: "auto" }).format(number, unit);
  };

  window.VYDRALIS_LANGUAGE = Object.freeze({
    catalog, supported: Object.freeze(supported), normalize, detect, initial, apply,
    localeTag, formatDate, formatNumber, formatCurrency, formatRelativeTime
  });
})();