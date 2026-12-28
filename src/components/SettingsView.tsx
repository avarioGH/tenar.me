"use client";

import React, { useState } from "react";
import { KeyRound, LogOut, Palette, ShieldCheck } from "lucide-react";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function SettingsView({
  username,
  onLogout,
}: {
  username: string;
  onLogout: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "error", text: data.error || "Gagal mengganti password." });
      } else {
        setStatus({ type: "success", text: "Password pribadi berhasil diperbarui." });
        setCurrentPassword("");
        setNewPassword("");
      }
    } catch {
      setStatus({ type: "error", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-5">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-[var(--pastel-accent)] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[var(--pastel-accent-text)]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold truncate">Akun Pribadi</h2>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              Masuk sebagai <span className="font-mono font-semibold">{username}</span>
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-sm font-semibold flex items-center gap-2 mb-4">
          <Palette className="w-4 h-4 text-[var(--accent)]" />
          Tampilan & Warna Tema
        </h2>
        <ThemeSwitcher />
      </section>

      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-sm font-semibold flex items-center gap-2 mb-4">
          <KeyRound className="w-4 h-4 text-[var(--accent)]" />
          Ubah Password Login
        </h2>

        <form onSubmit={handlePasswordChange} className="space-y-3.5">
          <div>
            <label
              htmlFor="current-pw"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Password Saat Ini
            </label>
            <input
              id="current-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm focus:outline-none focus:border-[var(--focus-ring)]"
            />
          </div>

          <div>
            <label
              htmlFor="new-pw"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Password Baru (minimal 6 karakter)
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm focus:outline-none focus:border-[var(--focus-ring)]"
            />
          </div>

          {status && (
            <div
              role="alert"
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                status.type === "success"
                  ? "bg-[var(--pastel-mint)] text-[var(--pastel-mint-text)]"
                  : "bg-[var(--pastel-rose)] text-[var(--pastel-rose-text)]"
              }`}
            >
              {status.text}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold hover:opacity-90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            {saving ? "Menyimpan..." : "Simpan Password Baru"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">Sesi Login</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Keluar dari dashboard pribadi di perangkat ini.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] px-4 rounded-xl border border-[var(--danger)]/40 text-[var(--danger)] text-xs font-semibold flex items-center gap-1.5 hover:bg-[var(--pastel-rose)] shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </section>
    </div>
  );
}
