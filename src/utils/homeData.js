import { getFullImageUrl } from "@/utils/imageHelper";
import { toTitleCase } from "@/utils/titleCase";

export const FALLBACK_IMG = "/img/sidebar-logo.svg";

export const DATE_OPTIONS = [
  { key: "all", mn: "Бүх огноо", en: "All dates" },
  { key: "today", mn: "Өнөөдөр", en: "Today" },
  { key: "tomorrow", mn: "Маргааш", en: "Tomorrow" },
  { key: "weekend", mn: "Энэ амралтын өдрүүдэд", en: "This weekend" },
  { key: "next7", mn: "Дараагийн 7 хоног", en: "Next 7 days" },
];

export function isOptimizableImageSrc(src) {
  if (!src || typeof src !== "string") return false;
  const trimmed = src.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return false;
  if (trimmed.toLowerCase().split("?")[0].endsWith(".svg")) return false;
  return trimmed.startsWith("/") || trimmed.startsWith("http://") || trimmed.startsWith("https://");
}

export function getPoster(item) {
  const raw = Array.isArray(item?.posterImage) ? item.posterImage[0] : item?.posterImage;
  if (!raw) return FALLBACK_IMG;
  const full = getFullImageUrl(raw);
  return full && !full.includes("sidebar-logo.svg") ? full : FALLBACK_IMG;
}

export function getMinPrice(evt) {
  if (evt.isFreeEvent) return { num: 0, text: "Үнэгүй", textEn: "Free" };
  const prices = (evt.tickets || []).map((t) => Number(t.price)).filter((p) => !isNaN(p) && p >= 0);
  if (prices.length === 0 && evt.price != null) prices.push(Number(evt.price) || 0);
  const min = prices.length > 0 ? Math.min(...prices) : 0;
  return {
    num: min,
    text: min > 0 ? `₮${min.toLocaleString()}` : "Үнэгүй",
    textEn: min > 0 ? `₮${min.toLocaleString()}` : "Free",
  };
}

export function formatDateShort(dateStr, timeStr, lang) {
  if (!dateStr) return lang === "mn" ? "Тун удахгүй" : "Coming Soon";
  const d = new Date(dateStr);
  if (isNaN(d)) return lang === "mn" ? "Тун удахгүй" : "Coming Soon";
  const mnM = ["1-р", "2-р", "3-р", "4-р", "5-р", "6-р", "7-р", "8-р", "9-р", "10-р", "11-р", "12-р"];
  const enM = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mnD = ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"];
  const enD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const t = timeStr || `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (lang === "mn") return `${mnM[d.getMonth()]} сарын ${d.getDate()}, ${mnD[d.getDay()]} · ${t}`;
  return `${enM[d.getMonth()]} ${d.getDate()}, ${enD[d.getDay()]} · ${t}`;
}

export function mapEvent(evt) {
  const price = getMinPrice(evt);
  return {
    id: evt._id,
    title: toTitleCase(evt.eventTitle || "Untitled"),
    titleMn: toTitleCase(evt.eventTitle_thi || evt.eventTitle || "Untitled"),
    image: getPoster(evt),
    venue: toTitleCase(evt.venueName || evt.venueAddress?.address || "Ulaanbaatar"),
    date: formatDateShort(evt.startDate, evt.startTime, "en"),
    dateMn: formatDateShort(evt.startDate, evt.startTime, "mn"),
    price: price.text,
    priceEn: price.textEn,
    priceNum: price.num,
    status: evt.status,
    isFeatured: Boolean(evt.isFeatured),
    addToSlider: Boolean(evt.addToSlider),
    href: `/eventDetails?id=${evt._id}`,
  };
}

export function formatCourseStartDate(startDate, lang = "mn") {
  if (!startDate) return lang === "mn" ? "Тун удахгүй" : "Coming Soon";
  const d = new Date(startDate);
  if (isNaN(d.getTime())) return lang === "mn" ? "Тун удахгүй" : "Coming Soon";
  const enM = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (lang === "mn") return `${d.getMonth() + 1}-р сарын ${d.getDate()}-нд эхэлнэ`;
  return `Starts ${enM[d.getMonth()]} ${d.getDate()}`;
}

export function mapCourse(crs) {
  const priceNum = Number(crs.price || 0);
  const sd = crs.startDate ? new Date(crs.startDate) : null;
  const enM = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return {
    id: crs._id,
    title: toTitleCase(crs.courseTitle || "Untitled"),
    titleMn: toTitleCase(crs.courseTitle_thi || crs.courseTitle || "Untitled"),
    image: getPoster(crs),
    venue: toTitleCase(crs.venueName || crs.venueAddress?.address || "Ulaanbaatar"),
    date: sd && !isNaN(sd) ? `Starts ${enM[sd.getMonth()]} ${sd.getDate()}` : "Coming soon",
    dateMn: sd && !isNaN(sd) ? `${sd.getMonth() + 1}-р сарын ${sd.getDate()}-нд` : "Тун удахгүй",
    price: priceNum > 0 ? `₮${priceNum.toLocaleString()}` : "Үнэгүй",
    priceEn: priceNum > 0 ? `₮${priceNum.toLocaleString()}` : "Free",
    status: crs.status,
    isFeatured: Boolean(crs.isFeatured),
    href: `/programDetails?id=${crs._id}`,
  };
}

export function mapOrganizer(o) {
  const avatarRaw = o.avatar ? getFullImageUrl(o.avatar) : FALLBACK_IMG;
  return {
    id: o._id,
    name: toTitleCase(o.name),
    avatar: avatarRaw && !avatarRaw.includes("sidebar-logo.svg") ? avatarRaw : FALLBACK_IMG,
    verified: o.verified,
    isPromoted: o.isPromoted,
    href: `/profile?id=${o._id}`,
  };
}

function getTzWallClockParts(dateObj, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(dateObj);
  const map = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const weekdayMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
    second: Number(map.second),
    isoWeekday: weekdayMap[map.weekday] || 1,
  };
}

function resolveStartTimestampMs(dateStr, timeZone) {
  if (!dateStr) return NaN;
  const s = String(dateStr).trim();
  if (!timeZone) return new Date(s).getTime();
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return new Date(s).getTime();
  const [, y, m, d, hh, mm, ss = "00"] = match;
  const wallAsUtc = Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss), 0);
  try {
    const rendered = getTzWallClockParts(new Date(wallAsUtc), timeZone);
    const renderedAsUtc = Date.UTC(rendered.year, rendered.month - 1, rendered.day, rendered.hour, rendered.minute, rendered.second, 0);
    return wallAsUtc - (renderedAsUtc - wallAsUtc);
  } catch {
    return new Date(s).getTime();
  }
}

/**
 * Matches backend "This weekend" filter: Friday 17:00 to Sunday 23:59:59.999 Ulaanbaatar time
 * (< Monday 00:00), excluding activities that already started or are no longer bookable.
 */
export function isWithinThisWeekendUB(rawItem, nowDate = new Date()) {
  if (!rawItem || !rawItem.startDate) return false;
  const st = String(rawItem.status || "").toLowerCase();
  if (["past", "cancelled", "canceled", "completed", "expired", "ended"].includes(st)) return false;
  if (rawItem.sessionStatus === "PAST") return false;
  if (!rawItem.isFreeEvent && rawItem.totalTickets > 0 && rawItem.leftSeats !== undefined && rawItem.leftSeats <= 0) {
    return false;
  }
  if (rawItem.totalSeats > 0 && rawItem.leftSeats !== undefined && rawItem.leftSeats <= 0) {
    return false;
  }

  const nowMs = nowDate.getTime();
  if (Array.isArray(rawItem.tickets) && rawItem.tickets.length > 0 && !rawItem.isFreeEvent) {
    const hasOpenTicket = rawItem.tickets.some((t) => {
      if (!t?.salesEnd) return true;
      const endMs = resolveStartTimestampMs(t.salesEnd, rawItem.timeZone);
      return isNaN(endMs) || endMs > nowMs;
    });
    if (!hasOpenTicket) return false;
  }

  const startMs = resolveStartTimestampMs(rawItem.startDate, rawItem.timeZone);
  if (isNaN(startMs)) return false;

  const ub = getTzWallClockParts(nowDate, "Asia/Ulaanbaatar");
  const daysToFri = 5 - ub.isoWeekday;
  const fri17Ms = Date.UTC(ub.year, ub.month - 1, ub.day + daysToFri, 17 - 8, 0, 0, 0);
  const mon00Ms = fri17Ms + 55 * 60 * 60 * 1000;

  return startMs >= fri17Ms && startMs < mon00Ms && startMs > nowMs;
}
