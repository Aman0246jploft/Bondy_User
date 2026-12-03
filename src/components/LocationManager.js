"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import authApi from "@/api/authApi";
import { saveUserLocation } from "@/utils/locationHelper";

export default function LocationManager() {
    const pathname = usePathname();

    useEffect(() => {
        if (pathname && pathname.startsWith("/public")) return;
        const handleLocationUpdate = async () => {
            if (!("geolocation" in navigator)) return;

            if (navigator.permissions && typeof navigator.permissions.query === "function") {
                try {
                    const perm = await navigator.permissions.query({ name: "geolocation" });
                    if (perm.state !== "granted") return;
                } catch (_) {
                    return;
                }
            } else {
                return;
            }

            const sessionUpdated = sessionStorage.getItem("location_synced");
            const cachedCoords = sessionStorage.getItem("user_coords");
            if (sessionUpdated && cachedCoords) return;

            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    // Save for all users (guests, customers, organizers)
                    saveUserLocation({ latitude, longitude });

                    const token = localStorage.getItem("token");
                    if (!token || sessionUpdated) return;

                        try {
                            // Try to get city/country information using a free reverse geocoding service
                            // Using Nominatim (OpenStreetMap)
                            const geoRes = await fetch(
                                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
                                {
                                    headers: {
                                        "Accept-Language": "en",
                                        "User-Agent": "Bondy-App"
                                    },
                                }
                            );

                            let city = "San Francisco";
                            let country = "USA";
                            let address = "";
                            let state = "";

                            if (geoRes.ok) {
                                const geoData = await geoRes.json();
                                city = geoData.address.city || geoData.address.town || geoData.address.village || geoData.address.county || city;
                                country = geoData.address.country || country;
                                address = geoData.display_name || "";
                                state = geoData.address.state || "";
                            }

                            const locationPayload = {
                                location: {
                                    latitude,
                                    longitude,
                                    city,
                                    country,
                                    address,
                                    state
                                }
                            };

                            const response = await authApi.updateProfile(locationPayload);
                            if (response.status) {
                                sessionStorage.setItem("location_synced", "true");
                                console.log("Global location updated:", locationPayload.location);
                            }
                        } catch (error) {
                            console.error("Global location update error:", error);
                            // Fallback to coordinates only if geocoding fails
                            const fallbackPayload = {
                                location: {
                                    latitude,
                                    longitude,
                                    city: "San Francisco",
                                    country: "USA",
                                    address: ""
                                }
                            };
                            await authApi.updateProfile(fallbackPayload);
                            sessionStorage.setItem("location_synced", "true");
                        }
                    },
                    (error) => {
                        console.warn("Geolocation permission denied or error:", error);
                    }
                );
        };

        const timer = setTimeout(handleLocationUpdate, 1500);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        const handleWheel = (e) => {
            if (
                document.activeElement &&
                document.activeElement.tagName === "INPUT" &&
                document.activeElement.type === "number"
            ) {
                document.activeElement.blur();
            }
        };
        window.addEventListener("wheel", handleWheel, { passive: true });
        return () => {
            window.removeEventListener("wheel", handleWheel);
        };
    }, []);

    return null;
}
