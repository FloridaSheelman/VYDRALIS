(() => {
  "use strict";

  // Only locales with complete first-party UI dictionaries are enabled here.
  // The registry is intentionally explicit: unsupported locales fall back to English.
  const catalog = Object.freeze({
    en: Object.freeze({ name: "English", nativeName: "English", direction: "ltr" }),
    ru: Object.freeze({ name: "Russian", nativeName: "Русский", direction: "ltr" }),
    tg: Object.freeze({ name: "Tajik", nativeName: "Тоҷикӣ", direction: "ltr" })
  });
  const supported = Object.keys(catalog);
  const normalize = (value) => {
    const candidate = String(value || "").trim().toLowerCase().split(/[-_]/)[0];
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

  window.VYDRALIS_LANGUAGE = Object.freeze({
    catalog,
    supported: Object.freeze(supported),
    normalize,
    detect,
    initial,
    apply
  });
})();