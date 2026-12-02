"use client";

import React from "react";

export default function GlobalLoader({ fullScreen = true, message = "" }) {
  const containerStyle = fullScreen
    ? {
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        background: "rgba(13, 18, 18, 0.22)",
        pointerEvents: "none",
        color: "#ffffff",
      }
    : {
        width: "100%",
        minHeight: "50vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
        color: "#ffffff",
        padding: "40px 20px",
      };

  return (
    <div style={containerStyle} aria-live="polite" aria-busy="true">
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img
          src="/img/bondy-logo.svg"
          alt="Bondy"
          style={{
            height: 48,
            width: "auto",
            animation: "bondyPulse 1.8s ease-in-out infinite",
            filter: "drop-shadow(0 0 16px rgba(35, 173, 164, 0.45))",
          }}
        />

        {message && (
          <p
            style={{
              marginTop: 16,
              fontSize: 14,
              color: "var(--bd-gray-400, #9ca3af)",
              fontWeight: 500,
            }}
          >
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
