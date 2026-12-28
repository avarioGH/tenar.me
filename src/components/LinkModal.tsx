"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { LinkRecord } from "@/lib/db";

const PRESET_TAGS = ["General", "Social", "Work", "Dev", "Personal"];

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function LinkModal({
  mode,
  initialLink,
  origin,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  initialLink?: LinkRecord | null;
  origin: string;
  onClose: () => void;
  onSaved: (link: LinkRecord) => void;
}) {
  const [destinationUrl, setDestinationUrl] = useState(
    initialLink?.destination_url || ""
  );
  const [slug, setSlug] = useState(initialLink?.slug || "");
  const [title, setTitle] = useState(initialLink?.title || "");
  const [tag, setTag] = useState(initialLink?.tag || "General");
  const [expiresAt, setExpiresAt] = useState(
    toLocalDateTimeInput(initialLink?.expires_at)
  );
  const [isActive, setIsActive] = useState(
    initialLink ? initialLink.is_active === 1 : true
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const endpoint =
        mode === "create" ? "/api/links" : `/api/links/${initialLink?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationUrl,
          slug: slug.trim(),
          title,
          tag,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan shortlink.");
        setSaving(false);
        return;
      }
      onSaved(data.link);
    } catch {
      setError("Terjadi kesalahan jaringan.");
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 id="link-modal-title" className="text-lg font-semibold">
            {mode === "create" ? "Buat Shortlink Baru" : "Edit Shortlink"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="modal-dest-url"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              URL Tujuan *
            </label>
            <input
              id="modal-dest-url"
              type="text"
              required
              value={destinationUrl}
              onChange={(e) => setDestinationUrl(e.target.value)}
              placeholder="https://contoh.com/artikel-panjang-sekali"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20"
            />
          </div>

          <div>
            <label
              htmlFor="modal-slug"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Custom Slug (opsional — kosongkan untuk acak)
            </label>
            <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] overflow-hidden focus-within:border-[var(--focus-ring)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20">
              <span className="px-3 text-xs font-mono text-[var(--text-secondary)] border-r border-[var(--border-subtle)] shrink-0 max-w-[140px] truncate">
                {origin.replace(/^https?:\/\//, "")}/
              </span>
              <input
                id="modal-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="ig-ku"
                className="w-full min-w-0 min-h-[44px] px-3 bg-transparent font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="modal-title"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Judul / Catatan
              </label>
              <input
                id="modal-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Profil Instagram"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--focus-ring)]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-tag"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Kategori / Tag
              </label>
              <select
                id="modal-tag"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--focus-ring)]"
              >
                {PRESET_TAGS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label
                htmlFor="modal-expires"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Kedaluwarsa (opsional)
              </label>
              <input
                id="modal-expires"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--focus-ring)]"
              />
            </div>

            {mode === "edit" && (
              <label className="flex items-center justify-between min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] cursor-pointer">
                <span className="text-xs font-medium">Status Aktif</span>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
              </label>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--danger)]/30 bg-[var(--pastel-rose)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border-subtle)] text-sm font-medium hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold hover:opacity-90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
            >
              {saving
                ? "Menyimpan..."
                : mode === "create"
                ? "Buat Link"
                : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
