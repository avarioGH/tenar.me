"use client";

import React from "react";
import { Check, Moon, Palette, Sun, SunMedium } from "lucide-react";
import { AccentColor, SurfaceMode, useTheme } from "./ThemeProvider";

const MODES: { id: SurfaceMode; label: string; icon: React.ReactNode }[] = [
  { id: "paper", label: "Warm Paper", icon: <SunMedium className="w-3.5 h-3.5" /> },
  { id: "light", label: "Light", icon: <Sun className="w-3.5 h-3.5" /> },
  { id: "dark", label: "Dark", icon: <Moon className="w-3.5 h-3.5" /> },
];

const ACCENTS: { id: AccentColor; label: string; swatch: string }[] = [
  { id: "sage", label: "Sage", swatch: "#2f6f64" },
  { id: "cobalt", label: "Cobalt", swatch: "#2563eb" },
  { id: "indigo", label: "Indigo", swatch: "#4f46e5" },
  { id: "amber", label: "Amber", swatch: "#b45309" },
  { id: "rose", label: "Rose", swatch: "#be123c" },
];

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { mode, accent, setMode, setAccent } = useTheme();

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div>
        <p className="text-xs font-medium text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5" />
          Mode Tampilan
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`min-h-[40px] px-2 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] ${
                mode === m.id
                  ? "border-[var(--accent)] bg-[var(--pastel-accent)] text-[var(--pastel-accent-text)] font-semibold"
                  : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {m.icon}
              <span className="truncate">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">
          Warna Aksen
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENTS.map((a) => {
            const active = accent === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setAccent(a.id)}
                aria-label={`Pilih warna ${a.label}`}
                title={a.label}
                className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] ${
                  active
                    ? "border-[var(--accent)] bg-[var(--pastel-accent)] text-[var(--pastel-accent-text)] font-semibold"
                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: a.swatch }}
                >
                  {active && <Check className="w-2.5 h-2.5 text-white" />}
                </span>
                <span>{a.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
