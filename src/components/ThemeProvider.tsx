"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";

export type SurfaceMode = "paper" | "light" | "dark";
export type AccentColor = "sage" | "cobalt" | "indigo" | "amber" | "rose";

interface ThemeContextValue {
  mode: SurfaceMode;
  accent: AccentColor;
  setMode: (mode: SurfaceMode) => void;
  setAccent: (accent: AccentColor) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "paper",
  accent: "sage",
  setMode: () => {},
  setAccent: () => {},
});

function subscribeTheme(callback: () => void) {
  window.addEventListener("tenar-theme-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("tenar-theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getModeSnapshot(): SurfaceMode {
  const saved = localStorage.getItem("tenar_surface_mode");
  if (saved === "paper" || saved === "light" || saved === "dark") return saved;
  return "paper";
}

function getAccentSnapshot(): AccentColor {
  const saved = localStorage.getItem("tenar_accent_color");
  if (
    saved === "sage" ||
    saved === "cobalt" ||
    saved === "indigo" ||
    saved === "amber" ||
    saved === "rose"
  ) {
    return saved;
  }
  return "sage";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const mode = useSyncExternalStore(
    subscribeTheme,
    getModeSnapshot,
    () => "paper" as SurfaceMode
  );
  const accent = useSyncExternalStore(
    subscribeTheme,
    getAccentSnapshot,
    () => "sage" as AccentColor
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-mode", mode);
    document.documentElement.setAttribute("data-accent", accent);
  }, [mode, accent]);

  const setMode = (next: SurfaceMode) => {
    localStorage.setItem("tenar_surface_mode", next);
    document.documentElement.setAttribute("data-mode", next);
    window.dispatchEvent(new Event("tenar-theme-change"));
  };

  const setAccent = (next: AccentColor) => {
    localStorage.setItem("tenar_accent_color", next);
    document.documentElement.setAttribute("data-accent", next);
    window.dispatchEvent(new Event("tenar-theme-change"));
  };

  return (
    <ThemeContext.Provider value={{ mode, accent, setMode, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
