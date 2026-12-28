"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Link2, Lock, Palette } from "lucide-react";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function LoginScreen({
  showDefaultHint,
}: {
  showDefaultHint: boolean;
}) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal.");
        setLoading(false);
        return;
      }
      window.location.reload();
    } catch {
      setError("Terjadi kesalahan jaringan. Coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="flex items-center justify-between px-4 sm:px-8 py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0 shadow-xs">
            <Link2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-mono font-semibold text-base tracking-tight truncate">
            tenar.me
          </span>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setThemeOpen((v) => !v)}
            aria-label="Atur tema dan warna"
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium flex items-center gap-1.5 hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <Palette className="w-4 h-4 text-[var(--accent)]" />
            <span>Tema</span>
          </button>
          {themeOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-lg z-40">
              <ThemeSwitcher compact />
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-accent)] px-3 py-1 text-xs font-mono font-semibold text-[var(--pastel-accent-text)]">
              <Lock className="w-3 h-3" aria-hidden="true" />
              PRIVATE STUDIO
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight mb-1.5">
            Masuk ke tenar.me
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mb-6 leading-relaxed">
            Kelola shortlink pribadi, pantau klik, dan buat QR code dalam satu tempat.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20"
                placeholder="admin"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] pl-3.5 pr-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:bg-[var(--bg-surface)] focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Lihat password"
                  }
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--danger)]/25 bg-[var(--pastel-rose)] px-3.5 py-2.5 text-xs font-medium text-[var(--pastel-rose-text)]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              {loading ? "Memverifikasi..." : "Masuk"}
            </button>
          </form>

          {showDefaultHint && (
            <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              Default lokal: <code className="font-mono font-semibold text-[var(--text-primary)]">admin</code> /{" "}
              <code className="font-mono font-semibold text-[var(--text-primary)]">tenar123</code>. Segera ubah di menu Pengaturan setelah masuk.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
