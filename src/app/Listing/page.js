"use client";
import "@/app/legacy-styles";

import { useSearchParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import Header from "../../components/Header";
import FAQ from "../../components/FAQ";
import Footer from "../../components/Footer";
import Field from "../../components/Field";
import { Container } from "react-bootstrap";
import PaginationComponent from "@/components/PaginationComponent";
import eventApi from "@/api/eventApi";
import categoryApi from "@/api/categoryApi";
import { useLanguage } from "@/context/LanguageContext";
import GlobalLoader from "@/components/GlobalLoader";

/* ── helpers ───────────────────────────────────────────── */
const SECTION_META = {
  recommended: {
    filter: "recommended",
    title: "Recommended",
    subtitle: "Hand-picked events just for you 🎯✨",
  },
  nearYou: {
    filter: "nearYou",
    title: "Near You",
    subtitle: "Discover what's happening around you 📍🎶",
  },
  week: {
    filter: "thisWeek",
    title: "Upcoming",
    subtitle: "Don't miss out — these events are right around the corner 🗓️🔥",
  },
  thisWeek: {
    filter: "thisWeek",
    title: "This Week",
    subtitle: "Discover events happening this week 🗓️🔥",
  },
  thisWeekend: {
    filter: "thisWeekend",
    title: "This Weekend",
    subtitle: "Exciting events happening this weekend 🗓️🔥",
  },
  weekend: {
    filter: "thisWeekend",
    title: "This Weekend",
    subtitle: "Exciting events happening this weekend 🗓️🔥",
  },
  today: {
    filter: "today",
    title: "Today",
    subtitle: "Events happening today 🗓️🔥",
  },
  tomorrow: {
    filter: "tomorrow",
    title: "Tomorrow",
    subtitle: "Events happening tomorrow 🗓️🔥",
  },
  nextWeek: {
    filter: "nextWeek",
    title: "Next Week",
    subtitle: "Plan ahead for next week's events 🗓️🔥",
  },
  thisMonth: {
    filter: "thisMonth",
    title: "This Month",
    subtitle: "Events happening throughout this month 🗓️🔥",
  },
  thisYear: {
    filter: "thisYear",
    title: "This Year",
    subtitle: "Events happening this year 🗓️🔥",
  },
  upcoming: {
    filter: "upcoming",
    title: "Upcoming",
    subtitle: "Don't miss these upcoming events 🗓️🔥",
  },
  past: {
    filter: "past",
    title: "Past",
    subtitle: "Past events 🗓️🔥",
  },
  happeningSoon: {
    filter: "happeningSoon",
    title: "Upcoming",
    subtitle: "Don't miss out — these events are right around the corner 🗓️🔥",
  },
  all: {
    filter: "all",
    title: "Events",
    subtitle: "Browse all events 🎉",
  },
};

const LIMIT = 12;

/* ── inner component (needs Suspense boundary for useSearchParams) ── */
function ListingContent() {
  const searchParams = useSearchParams();
  const type = searchParams.get("type") || "all"; // Default to all if category might be present
  const categoryId = searchParams.get("category");
  const { t } = useLanguage();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryDetail, setCategoryDetail] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterParams, setFilterParams] = useState({
    search: "",
    latitude: null,
    longitude: null,
    startDate: "",
    endDate: "",
  });

  const totalPages = Math.ceil(total / LIMIT);

  // Determine metadata display
  let meta = SECTION_META[type] || SECTION_META.all;
  // map to translation keys for title/subtitle
  const titleKeyMap = {
    recommended: "recommended",
    nearYou: "nearYou",
    week: "happeningSoon",
    thisWeek: "thisWeek",
    thisWeekend: "thisWeekend",
    weekend: "thisWeekend",
    today: "today",
    tomorrow: "tomorrow",
    nextWeek: "nextWeek",
    thisMonth: "thisMonth",
    thisYear: "thisYear",
    upcoming: "upcoming",
    past: "past",
    happeningSoon: "happeningSoon",
    all: "events",
  };
  const subtitleKeyMap = {
    recommended: "recommendedSubtitle",
    nearYou: "nearYouSubtitle",
    week: "happeningSoonSubtitle",
    thisWeek: "thisWeekSubtitle",
    thisWeekend: "thisWeekendSubtitle",
    weekend: "thisWeekendSubtitle",
    today: "todaySubtitle",
    tomorrow: "tomorrowSubtitle",
    nextWeek: "nextWeekSubtitle",
    thisMonth: "thisMonthSubtitle",
    thisYear: "thisYearSubtitle",
    upcoming: "upcomingSubtitle",
    past: "pastSubtitle",
    happeningSoon: "happeningSoonSubtitle",
    all: "allSubtitle",
  };

  let displayTitle = t(titleKeyMap[type] || titleKeyMap.all);
  let displaySubtitle = t(subtitleKeyMap[type] || subtitleKeyMap.all);

  if (categoryId && categoryDetail) {
    displayTitle = categoryDetail.name.charAt(0).toUpperCase() + categoryDetail.name.slice(1);
    displaySubtitle = t("listingDiscoverIn", { category: categoryDetail.name });
  }

  useEffect(() => {
    if (meta?.title) {
      document.title = `${meta.title} | Bondy`;
    }
  }, [meta]);

  // Fetch Category Details if categoryId is present
  useEffect(() => {
    if (categoryId) {
      const fetchCategory = async () => {
        try {
          const res = await categoryApi.getCategoryDetails(categoryId);
          if (res?.data && res?.data?.category) {
            setCategoryDetail(res?.data?.category);
          }
        } catch (err) {
          console.error("Error fetching category details:", err);
        }
      };
      fetchCategory();
    } else {
      setCategoryDetail(null);
    }
  }, [categoryId]);

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      try {
        let params = {
          limit: LIMIT,
          page,
          filter: meta.filter || "all",
          search: filterParams.search,
          latitude: filterParams.latitude,
          longitude: filterParams.longitude,
          startDate: filterParams.startDate || undefined,
          endDate: filterParams.endDate || undefined,
          categoryId: categoryId || "",
          status: "Upcoming,Live",
          excludemyevents: true,
        };

        const isNearYou = (meta.filter === "nearYou" || type === "nearYou");

        // Only fetch browser geolocation if nearYou is selected and no manual location was provided
        if (isNearYou && !params.latitude) {
          try {
            const pos = await new Promise((resolve, reject) =>
              navigator.geolocation.getCurrentPosition(resolve, reject),
            );
            params.latitude = pos.coords.latitude;
            params.longitude = pos.coords.longitude;
          } catch {
            console.warn("Location access denied or failed, falling back to all events");
            delete params.latitude;
            delete params.longitude;
            params.filter = "all";
          }
        }

        let response = await eventApi.getEvents(params);
        let fetchedEvents = response?.data?.events || [];
        let fetchedTotal = response?.data?.total || 0;

        // Fallback for nearYou if 0 events found nearby (e.g. user location is far away)
        if (isNearYou && fetchedEvents.length === 0) {
          const fallbackParams = {
            ...params,
            filter: "all",
            status: "Upcoming,Live",
            excludemyevents: true,
          };
          delete fallbackParams.latitude;
          delete fallbackParams.longitude;
          const fallbackRes = await eventApi.getEvents(fallbackParams);
          if (fallbackRes?.data) {
            fetchedEvents = fallbackRes.data.events || [];
            fetchedTotal = fallbackRes.data.total || 0;
          }
        }

        setEvents(fetchedEvents);
        setTotal(fetchedTotal);
      } catch (err) {
        console.error("Error fetching events:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [page, type, filterParams, categoryId]);

  const handleSearch = (newFilters) => {
    setFilterParams({
      search: newFilters.search || "",
      latitude: newFilters.latitude || null,
      longitude: newFilters.longitude || null,
      startDate: newFilters.startDate || "",
      endDate: newFilters.endDate || "",
    });
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (loading && events.length === 0) {
    return <GlobalLoader fullScreen />;
  }

  return (
    <>
      {/* ── Banner ─────────────────────────────── */}
      <div className="listing_page">
        <div className="breadcrumb_text">
          <h1>{displayTitle}</h1>
          <p>{displaySubtitle}</p>
        </div>
        <Header />
      </div>

      {/* ── Search field ───────────────────────── */}
      <div className="listing_bannr_field">
        <Container>
          <Field
            onSearch={handleSearch}
            label={t("eventType")}
            placeholder={t("eventTypePlaceholder")}
          />
        </Container>
      </div>

      {/* ── Event grid ─────────────────────────── */}
      <section className="recommended-section">
        <div className="container">
          {loading ? (
            <p className="text-center py-5">{t("loading")}</p>
          ) : events.length === 0 ? (
            <p className="text-center py-5">{t("noEventsFound")}</p>
          ) : (
            <div className="row gy-5">
              {events.map((item, index) => (
                <div key={item._id} className="col-lg-3 col-md-6 col-sm-12">
                  <Link href={`/eventDetails?id=${item._id}`}>
                    <div className="event_main_cart">
                      <div className="recommended-card">
                        {(item.isFeatured || item.fetcherEvent) && (
                          <span className="event-badge">{t("featured")}</span>
                        )}
                        <img
                          src={
                            item.posterImage && item.posterImage[0]
                              ? item.posterImage[0]
                              : "/img/sidebar-logo.svg"
                          }
                          alt={item.eventTitle}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "/img/sidebar-logo.svg";
                          }}
                        />
                      </div>

                      <div className="card-overlay">
                        <div className="overlay-content">
                          {/* timer for first 2 cards */}
                          {/* {index < 2 && (
                            <div className="time_main">
                              <div className="timing_box">
                                <span>
                                  <img src="/img/Stopwatch.svg" alt="timer" />{" "}
                                  Time to end
                                </span>
                                <span>06:34:15</span>
                              </div>
                            </div>
                          )} */}

                          <span className="artist-name">{item.eventTitle}</span>

                          <div className="event-meta">
                            <span>
                              <img src="/img/date_icon.svg" alt="date" />{" "}
                              {item.startDate
                                ? new Date(item.startDate).toLocaleDateString()
                                : t("dateTBD")}
                            </span>
                            <span>
                              <img src="/img/loc_icon.svg" alt="location" />{" "}
                              {item.venueAddress
                                ? item.venueAddress.city
                                  ? item.venueAddress.city.length > 20
                                    ? item.venueAddress.city.substring(0, 20) + "..."
                                    : item.venueAddress.city
                                  : t("locationLabel")
                                : t("onlineLabel")}
                            </span>
                          </div>

                          <div className="price-tag">
                            {(() => {
                              if (!item.tickets || item.tickets.length === 0) return t("freeLabel");
                              const prices = item.tickets.map(tk => tk.price).filter(p => typeof p === 'number');
                              if (prices.length === 0) return t("freeLabel");
                              const minPrice = Math.min(...prices);
                              return minPrice === 0 ? (t("free") || "Free") : `₮${minPrice}`;
                            })()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          )}

          {/* ── Pagination ────────────────────── */}
          <PaginationComponent
            currentPage={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      </section>

      <FAQ />
      <Footer />
    </>
  );
}

/* ── Page wrapper (Suspense required by Next.js for useSearchParams) ── */
export default function Page() {
  return (
    <Suspense fallback={<p className="text-center py-5">Loading…</p>}>
      <ListingContent />
    </Suspense>
  );
}
