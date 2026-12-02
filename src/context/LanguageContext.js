"use client";
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { mn as mnTranslations } from "./translations/mn";

const loadedTranslations = { mn: mnTranslations };
let enLoadPromise = null;

function loadEnglishTranslations() {
  if (loadedTranslations.en) return Promise.resolve(loadedTranslations.en);
  if (!enLoadPromise) {
    enLoadPromise = import("./translations/en").then((mod) => {
      loadedTranslations.en = mod.en || mod.default?.en || {};
      return loadedTranslations.en;
    });
  }
  return enLoadPromise;
}
import userSettingApi from "@/api/userSettingApi";
import toast from "react-hot-toast";

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState("mn");
  const isInitialSyncDone = useRef(false);

  useEffect(() => {
    const initializeLanguage = async () => {
      let activeLang = "mn";

      // 1. Local storage fallback (instant)
      const savedLang = localStorage.getItem("app_lang") || localStorage.getItem("language");
      if (savedLang) {
        activeLang = savedLang;
        setLanguage(savedLang);
        localStorage.setItem("app_lang", savedLang);
        localStorage.setItem("language", savedLang);
      } else {
        localStorage.setItem("app_lang", "mn");
        localStorage.setItem("language", "mn");
      }

      // 2. Sync from backend if logged in
      const token = localStorage.getItem("token");
      if (token && !isInitialSyncDone.current) {
        try {
          const res = await userSettingApi.getUserSetting();
          if (res.status && res.data && res.data.language) {
            const dbLang = res.data.language === "Mongolian" ? "mn" : "en";
            // Only update if it's different from current state (which might have been toggled by user while loading)
            setLanguage((prev) => {
              if (prev !== dbLang && !localStorage.getItem("manual_lang_switch")) {
                localStorage.setItem("app_lang", dbLang);
                return dbLang;
              }
              return prev;
            });
          }
        } catch (error) {
          console.error("Failed to sync language context:", error);
        } finally {
          isInitialSyncDone.current = true;
          localStorage.removeItem("manual_lang_switch");
        }
      }
    };

    initializeLanguage();
  }, []);

  const changeLanguage = useCallback(async (lang) => {
    setLanguage(lang);
    localStorage.setItem("app_lang", lang);
    localStorage.setItem("language", lang);
    localStorage.setItem("manual_lang_switch", "true"); // Flag to prevent override by initial sync if it's still pending

    // Sync to backend
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payload = {
          language: lang === "mn" ? "Mongolian" : "English"
        };
        const res = await userSettingApi.updateUserSetting(payload);
        if (res.status) {
          // toast.success(translations[lang]?.languageUpdated || "Language preference saved");
        }
      } catch (error) {
        console.error("Failed to save language preference to backend:", error);
      }
    }
  }, []);

  const [localeRevision, setLocaleRevision] = useState(0);

  useEffect(() => {
    if (language === "en" && !loadedTranslations.en) {
      loadEnglishTranslations().then(() => setLocaleRevision((v) => v + 1));
    }
  }, [language]);

  const t = useCallback((key, params = {}) => {
    let text = loadedTranslations[language]?.[key] || loadedTranslations["en"]?.[key] || loadedTranslations["mn"]?.[key] || key;
    // Interpolate {variableName} placeholders with provided params
    Object.entries(params).forEach(([paramKey, paramValue]) => {
      text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), paramValue);
    });
    return text;
  }, [language, localeRevision]);

  const value = useMemo(() => ({
    language,
    changeLanguage,
    t
  }), [language, changeLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
