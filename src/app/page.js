import HomeClient from "@/components/HomeClient";
import { mapEvent, mapCourse, mapOrganizer } from "@/utils/homeData";

export const revalidate = 60;

export const metadata = {
  title: "Bondy — Events, Courses & Tickets",
};

async function fetchJson(apiUrl, path) {
  try {
    const res = await fetch(`${apiUrl}${path}`, {
      next: { revalidate: 60 },
      headers: {
        "Accept-Language": "mn",
        language: "mn",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function getInitialHomeData() {
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "https://api.bondy.mn/api/v1").replace(/\/+$/, "");

  const [heroPayload, soonPayload, coursePayload, weekendPayload, organizerPayload] =
    await Promise.all([
      fetchJson(apiUrl, "/event/list?addToSlider=true&status=Live,Upcoming&limit=10"),
      fetchJson(apiUrl, "/event/list?status=Live,Upcoming&limit=10"),
      fetchJson(apiUrl, "/course/list?status=Live,Upcoming&limit=10"),
      fetchJson(apiUrl, "/event/list?filter=thisweekend&status=Live,Upcoming&limit=8"),
      fetchJson(apiUrl, "/user/organizers?limit=8"),
    ]);

  const heroRaw = (heroPayload?.data || heroPayload)?.events || [];
  const soonRaw = (soonPayload?.data || soonPayload)?.events || [];
  const crsRaw = (coursePayload?.data || coursePayload)?.courses || [];
  const wkRaw = (weekendPayload?.data || weekendPayload)?.events || [];
  const orgRaw = organizerPayload?.data?.organizers || organizerPayload?.organizers || [];

  const soonEvts = soonRaw.map(mapEvent);
  const sliderEvts = heroRaw.filter((e) => e.addToSlider).map(mapEvent);
  const heroSlides = sliderEvts.length > 0 ? sliderEvts : soonEvts.slice(0, 5);
  const wkEvts = wkRaw.map(mapEvent);

  return {
    heroSlides,
    eventsStartingSoon: soonEvts,
    coursesStartingSoon: crsRaw.map(mapCourse),
    weekendEvents: wkEvts.length > 0 ? wkEvts : soonEvts.slice(0, 6),
    organizers: orgRaw.slice(0, 8).map(mapOrganizer),
  };
}

export default async function HomePage() {
  const initialData = await getInitialHomeData();
  return <HomeClient initialData={initialData} />;
}
