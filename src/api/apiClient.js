import axios from "axios";
import toast from "react-hot-toast";
import { toTitleCase, deepCapitalizeTitles } from "@/utils/titleCase";

export { toTitleCase, deepCapitalizeTitles };

const apiClient = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

apiClient.interceptors.request.use(
    (config) => {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        const lang = typeof window !== "undefined" ? (localStorage.getItem("app_lang") || localStorage.getItem("language") || "mn") : "mn";
        config.headers["Accept-Language"] = lang;
        config.headers["language"] = lang;
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

let cachedBackendMessages = null;
let cachedMnToEnBackend = null;
let cachedTranslations = null;
let localizationMapsPromise = null;

async function ensureLocalizationMaps() {
    if (cachedBackendMessages && cachedMnToEnBackend && cachedTranslations) return;
    if (!localizationMapsPromise) {
        localizationMapsPromise = Promise.all([
            import("@/utils/backendMessages"),
            import("@/context/translations/mn"),
            import("@/context/translations/en"),
        ]).then(([bmMod, mnMod, enMod]) => {
            const bm = bmMod.backendMessages || {};
            const reverse = {};
            Object.entries(bm).forEach(([enMsg, mnMsg]) => {
                if (mnMsg && enMsg) {
                    reverse[mnMsg] = enMsg;
                }
            });
            cachedBackendMessages = bm;
            cachedMnToEnBackend = reverse;
            cachedTranslations = {
                mn: mnMod.mn || {},
                en: enMod.en || {},
            };
        }).catch(() => {
            cachedBackendMessages = cachedBackendMessages || {};
            cachedMnToEnBackend = cachedMnToEnBackend || {};
            cachedTranslations = cachedTranslations || { mn: {}, en: {} };
        });
    }
    return localizationMapsPromise;
}

export const localizeMessage = (message) => {
    if (!message || typeof message !== "string") return message;
    let lang = "mn";
    try {
        if (typeof window !== "undefined") {
            lang = localStorage.getItem("app_lang") || localStorage.getItem("language") || "mn";
        }
    } catch (e) {
        lang = "mn";
    }

    const translationsMap = cachedTranslations || {};
    const backendMessages = cachedBackendMessages || {};
    const mongolianToEnglishBackend = cachedMnToEnBackend || {};

    // 1. Direct translation key match in UI translations
    if (translationsMap[lang] && translationsMap[lang][message]) return translationsMap[lang][message];

    // 2. If target language is English
    if (lang === "en") {
        if (mongolianToEnglishBackend[message]) return mongolianToEnglishBackend[message];
        for (const [mnKey, enVal] of Object.entries(mongolianToEnglishBackend)) {
            if (mnKey && message.startsWith(mnKey)) {
                return message.replace(mnKey, enVal);
            }
        }
        const mnEntries = Object.entries(translationsMap.mn || {});
        const foundMn = mnEntries.find(([, v]) => v === message);
        if (foundMn) {
            const key = foundMn[0];
            return translationsMap.en?.[key] || message;
        }
    }

    // 3. If target language is Mongolian
    if (lang === "mn") {
        if (backendMessages[message]) return backendMessages[message];
        for (const [enKey, mnVal] of Object.entries(backendMessages)) {
            if (enKey && message.startsWith(enKey)) {
                return message.replace(enKey, mnVal);
            }
        }
        const enEntries = Object.entries(translationsMap.en || {});
        const foundEn = enEntries.find(([, v]) => v === message);
        if (foundEn) {
            const key = foundEn[0];
            return translationsMap.mn?.[key] || message;
        }
    }

    return message;
};

export const localizeMessageAsync = async (message) => {
    if (!message || typeof message !== "string") return message;
    await ensureLocalizationMaps();
    return localizeMessage(message);
};

// Title-casing helpers imported cleanly from @/utils/titleCase

apiClient.interceptors.response.use(
    async (response) => {
        const skipToast = response.config?.skipToast;
        const rawMsg = response.data?.message || "";
        const isAccountDisabled =
            response.data?.code === "ACCOUNT_DISABLED" ||
            rawMsg === "This account has been deactivated." ||
            rawMsg === "This account has been deactivated" ||
            rawMsg === "Your account has been disabled. Please contact support." ||
            rawMsg.includes("идэвхгүй болсон") ||
            rawMsg.includes("идэвхгүй болгосон") ||
            (response.data?.status === false && (
                rawMsg.toLowerCase().includes("account has been disabled") ||
                rawMsg.toLowerCase().includes("account has been deactivated") ||
                rawMsg.toLowerCase().includes("account is disabled") ||
                rawMsg.toLowerCase().includes("account is deactivated")
            ));

        const isInvalidToken =
            rawMsg === "Invalid or expired token" ||
            rawMsg.includes("Хүчингүй эсвэл хугацаа нь дууссан");

        if (response.data?.status === false && (isAccountDisabled || isInvalidToken)) {
            localStorage.removeItem("token");
            localStorage.removeItem("userProfile");
            localStorage.removeItem("registerEmail");

            if (!skipToast) {
                const displayMsg = isAccountDisabled
                    ? await localizeMessageAsync("This account has been deactivated.")
                    : await localizeMessageAsync(rawMsg || "Invalid or expired token");
                toast.error(displayMsg, { id: "auth-status-toast" });
            }

            const isAuthPage = typeof window !== "undefined" && (
                window.location.pathname.includes("/login") ||
                window.location.pathname.includes("/register") ||
                window.location.pathname.includes("/signup") ||
                window.location.pathname.includes("/forgotpassword") ||
                response.config?.url?.includes("/login") ||
                response.config?.url?.includes("/signup")
            );

            if (!isAuthPage) {
                setTimeout(() => {
                    window.location.href = "/";
                }, 1500);
            }
            return response.data;
        }

        if (!skipToast) {
            if (response.data?.status && response.data?.message) {
                if (typeof response.data.message === "string") {
                    // toast.success(response.data.message);
                }
            } else if (response.data?.status === false && response.data?.message) {
                const displayMsg = isAccountDisabled
                    ? await localizeMessageAsync("This account has been deactivated.")
                    : await localizeMessageAsync(response.data.message);
                toast.error(displayMsg, { id: "auth-status-toast" });
            }
        }
        if (response.data) {
            response.data = deepCapitalizeTitles(response.data);
        }
        return response.data;
    },
    async (error) => {
        const skipToast = error.config?.skipToast;
        const message = error.response?.data?.message || error.message || "Something went wrong";
        const code = error.response?.data?.code;
        const isAccountDisabled =
            code === "ACCOUNT_DISABLED" ||
            message === "This account has been deactivated." ||
            message === "This account has been deactivated" ||
            message === "Your account has been disabled. Please contact support." ||
            message.includes("идэвхгүй болсон") ||
            message.includes("идэвхгүй болгосон") ||
            message.toLowerCase().includes("account has been disabled") ||
            message.toLowerCase().includes("account has been deactivated") ||
            message.toLowerCase().includes("account is disabled") ||
            message.toLowerCase().includes("account is deactivated");

        const isForbiddenOrDisabled =
            error.response?.status === 401 ||
            error.response?.status === 403 ||
            isAccountDisabled;

        if (!skipToast) {
            const displayMsg = isAccountDisabled
                ? await localizeMessageAsync("This account has been deactivated.")
                : await localizeMessageAsync(message);
            toast.error(displayMsg, { id: "auth-status-toast" });
        }

        if (isForbiddenOrDisabled) {
            localStorage.removeItem("token");
            localStorage.removeItem("userProfile");
            localStorage.removeItem("registerEmail");

            const isAuthPage = typeof window !== "undefined" && (
                window.location.pathname.includes("/login") ||
                window.location.pathname.includes("/register") ||
                window.location.pathname.includes("/signup") ||
                window.location.pathname.includes("/forgotpassword") ||
                error.config?.url?.includes("/login") ||
                error.config?.url?.includes("/signup")
            );

            if (!isAuthPage) {
                setTimeout(() => {
                    window.location.href = "/";
                }, 1500);
            }
        }
        console.error("API Error:", message);
        return Promise.reject(error);
    }
);

export default apiClient;