"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Link2,
  LogOut,
  Menu,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  QrCode,
  Search,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import type { LinkRecord } from "@/lib/db";
import { LinkModal } from "./LinkModal";
import { QrModal } from "./QrModal";
import { AnalyticsView } from "./AnalyticsView";
import { SettingsView } from "./SettingsView";
import { ThemeSwitcher } from "./ThemeSwitcher";

type Tab = "links" | "analytics" | "settings";
type StatusFilter = "all" | "active" | "paused" | "expired";

const fmt = new Intl.NumberFormat("id-ID");

const TAG_TINT: Record<string, string> = {
  General: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
  Social: "bg-[var(--pastel-sky)] text-[var(--pastel-sky-text)]",
  Work: "bg-[var(--pastel-amber)] text-[var(--pastel-amber-text)]",
  Dev: "bg-[var(--pastel-mint)] text-[var(--pastel-mint-text)]",
  Personal: "bg-[var(--pastel-violet)] text-[var(--pastel-violet-text)]",
};

const emptySubscribe = () => () => {};

export function DashboardShell({
  username,
  initialLinks,
}: {
  username: string;
  initialLinks: LinkRecord[];
}) {
  const [tab, setTab] = useState<Tab>("links");
  const [links, setLinks] = useState<LinkRecord[]>(initialLinks);
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "https://tenar.me"
  );
  const [now] = useState(() => Date.now());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Quick create bar state
  const [quickUrl, setQuickUrl] = useState("");
  const [quickSlug, setQuickSlug] = useState("");
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);

  // Modals & drawers
  const [createOpen, setCreateOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkRecord | null>(null);
  const [qrLink, setQrLink] = useState<LinkRecord | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  useEffect(() => {
    const refreshOnFocus = () => {
      fetch("/api/links")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.links) setLinks(data.links);
        })
        .catch(() => {});
    };
    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, []);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [analyticsKey, setAnalyticsKey] = useState(0);

  const filteredLinks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return links.filter((l) => {
      const isExpired = l.expires_at
        ? new Date(l.expires_at).getTime() < now
        : false;
      if (statusFilter === "active" && (l.is_active !== 1 || isExpired))
        return false;
      if (statusFilter === "paused" && l.is_active !== 0) return false;
      if (statusFilter === "expired" && !isExpired) return false;
      if (q) {
        return (
          l.slug.toLowerCase().includes(q) ||
          l.destination_url.toLowerCase().includes(q) ||
          l.title.toLowerCase().includes(q) ||
          l.tag.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [links, search, statusFilter, now]);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickUrl.trim()) return;
    setQuickError(null);
    setQuickLoading(true);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationUrl: quickUrl,
          slug: quickSlug.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuickError(data.error || "Gagal membuat shortlink.");
        setQuickLoading(false);
        return;
      }
      const created: LinkRecord = data.link;
      setLinks((prev) => [created, ...prev]);
      setQuickUrl("");
      setQuickSlug("");
      setAnalyticsKey((k) => k + 1);
      // Copy newly created shortlink automatically
      const full = `${origin}/${created.slug}`;
      navigator.clipboard?.writeText(full).catch(() => {});
      setCopiedId(created.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setQuickError("Terjadi kesalahan jaringan.");
    } finally {
      setQuickLoading(false);
    }
  };

  const handleCopy = async (link: LinkRecord) => {
    const full = `${origin}/${link.slug}`;
    await navigator.clipboard.writeText(full);
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleToggleActive = async (link: LinkRecord) => {
    const nextActive = link.is_active !== 1;
    const res = await fetch(`/api/links/${link.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    if (res.ok) {
      const data = await res.json();
      setLinks((prev) =>
        prev.map((item) => (item.id === link.id ? data.link : item))
      );
      setAnalyticsKey((k) => k + 1);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/links/${id}`, { method: "DELETE" });
    if (res.ok) {
      setLinks((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      setAnalyticsKey((k) => k + 1);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shrink-0 sticky top-0 h-screen">
        <div className="flex items-center justify-between gap-2 px-2 py-2 mb-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
              <Link2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-mono font-semibold text-sm truncate">tenar.me</p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                Personal Studio
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="w-full min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 mb-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <Plus className="w-4 h-4" />
          Buat Shortlink
        </button>

        <nav aria-label="Menu Utama" className="space-y-1 flex-1 overflow-y-auto">
          <SidebarButton
            active={tab === "links"}
            onClick={() => setTab("links")}
            icon={<Link2 className="w-4 h-4" />}
            label="Shortlinks"
            badge={fmt.format(links.length)}
          />
          <SidebarButton
            active={tab === "analytics"}
            onClick={() => {
              setTab("analytics");
              setAnalyticsKey((k) => k + 1);
            }}
            icon={<BarChart3 className="w-4 h-4" />}
            label="Analytics"
          />
          <SidebarButton
            active={tab === "settings"}
            onClick={() => setTab("settings")}
            icon={<Settings className="w-4 h-4" />}
            label="Pengaturan"
          />
        </nav>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 relative">
          <button
            type="button"
            onClick={() => setThemeMenuOpen((v) => !v)}
            className="min-h-[44px] flex-1 px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-medium flex items-center justify-center gap-2 hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <Palette className="w-4 h-4 text-[var(--accent)]" />
            <span>Tema</span>
          </button>
          {themeMenuOpen && (
            <div className="absolute bottom-14 left-0 w-72 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xl z-50">
              <ThemeSwitcher compact />
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar"
            title="Keluar"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--border-subtle)] flex items-center justify-center text-[var(--pastel-rose-text)] hover:bg-[var(--pastel-rose)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
              <Link2 className="w-4 h-4" />
            </div>
            <span className="font-mono font-semibold text-sm truncate">
              tenar.me
            </span>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-[var(--pastel-accent)] text-[var(--pastel-accent-text)] font-medium">
            {username}
          </span>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-28 md:pb-10">
          {/* Page Heading */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight truncate">
                {tab === "links"
                  ? "Shortlinks Pribadi"
                  : tab === "analytics"
                  ? "Analitik Klik"
                  : "Pengaturan"}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] truncate">
                {tab === "links"
                  ? `${fmt.format(links.length)} tautan tersimpan di studio pribadi`
                  : tab === "analytics"
                  ? "Ringkasan performa tautan dan sumber trafik"
                  : "Keamanan akun dan preferensi sesi"}
              </p>
            </div>
          </div>

          {tab === "links" && (
            <div className="space-y-5">
              {/* Quick Shorten Bar */}
              <form
                onSubmit={handleQuickCreate}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    required
                    value={quickUrl}
                    onChange={(e) => setQuickUrl(e.target.value)}
                    placeholder="Tempel URL panjang di sini (https://...)"
                    aria-label="URL tujuan cepat"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--focus-ring)] focus:ring-2 focus:ring-[var(--focus-ring)]/20"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={quickSlug}
                      onChange={(e) => setQuickSlug(e.target.value)}
                      placeholder="/slug (opsional)"
                      aria-label="Custom slug opsional"
                      className="w-full sm:w-36 min-w-0 min-h-[44px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--focus-ring)]"
                    />
                    <button
                      type="submit"
                      disabled={quickLoading}
                      className="min-h-[44px] px-4 sm:px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold shrink-0 hover:opacity-90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      {quickLoading ? "..." : "Pendekkan"}
                    </button>
                  </div>
                </div>
                {quickError && (
                  <p
                    role="alert"
                    className="mt-2.5 text-xs font-medium text-[var(--danger)]"
                  >
                    {quickError}
                  </p>
                )}
              </form>

              {/* Search + Filters */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari slug, judul, atau URL..."
                    aria-label="Cari shortlink"
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--focus-ring)]"
                  />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                  {(
                    [
                      ["all", "Semua"],
                      ["active", "Aktif"],
                      ["paused", "Dijeda"],
                      ["expired", "Kedaluwarsa"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap border transition-colors focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] ${
                        statusFilter === val
                          ? "border-[var(--accent)] bg-[var(--pastel-accent)] text-[var(--pastel-accent-text)] font-semibold"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Links List */}
              {filteredLinks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--pastel-mint)] text-[var(--accent)] flex items-center justify-center mx-auto mb-3">
                    <Link2 className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-semibold mb-1">
                    {links.length === 0
                      ? "Belum ada shortlink"
                      : "Tidak ada hasil yang cocok"}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto mb-4">
                    {links.length === 0
                      ? "Tempel URL panjang di atas atau klik Buat Shortlink untuk memulai."
                      : "Coba ubah kata kunci pencarian atau filter status."}
                  </p>
                  {links.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setCreateOpen(true)}
                      className="min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90"
                    >
                      <Plus className="w-4 h-4" />
                      Buat Shortlink Pertama
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredLinks.map((link) => {
                    const isExpired = link.expires_at
                      ? new Date(link.expires_at).getTime() < now
                      : false;
                    const shortUrl = `${origin}/${link.slug}`;
                    const tagClass =
                      TAG_TINT[link.tag] ||
                      "bg-[var(--bg-subtle)] text-[var(--text-secondary)]";

                    return (
                      <article
                        key={link.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <a
                                href={`/${link.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-sm font-semibold text-[var(--accent)] hover:underline truncate max-w-full"
                              >
                                {origin.replace(/^https?:\/\//, "")}/{link.slug}
                              </a>

                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${tagClass}`}
                              >
                                {link.tag}
                              </span>

                              {isExpired ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--pastel-rose)] text-[var(--pastel-rose-text)]">
                                  Kedaluwarsa
                                </span>
                              ) : link.is_active === 1 ? (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--pastel-mint)] text-[var(--pastel-mint-text)]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                                  Aktif
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--pastel-amber)] text-[var(--pastel-amber-text)]">
                                  Dijeda
                                </span>
                              )}
                            </div>

                            {link.title && (
                              <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                                {link.title}
                              </p>
                            )}

                            <p className="text-xs text-[var(--text-secondary)] break-all line-clamp-1">
                              {link.destination_url}
                            </p>
                          </div>

                          {/* Actions & Clicks */}
                          <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)]">
                            <span className="font-mono text-xs font-medium px-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] mr-1">
                              {fmt.format(link.clicks_count)} klik
                            </span>

                            <button
                              type="button"
                              onClick={() => handleCopy(link)}
                              aria-label={`Salin ${shortUrl}`}
                              title="Salin shortlink"
                              className="min-w-[40px] min-h-[40px] rounded-xl border border-[var(--border-subtle)] flex items-center justify-center hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                            >
                              {copiedId === link.id ? (
                                <Check className="w-4 h-4 text-[var(--accent)]" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setQrLink(link)}
                              aria-label={`QR Code untuk /${link.slug}`}
                              title="QR Code"
                              className="min-w-[40px] min-h-[40px] rounded-xl border border-[var(--border-subtle)] flex items-center justify-center hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                            >
                              <QrCode className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleActive(link)}
                              aria-label={
                                link.is_active === 1
                                  ? `Jeda /${link.slug}`
                                  : `Aktifkan /${link.slug}`
                              }
                              title={
                                link.is_active === 1 ? "Jeda link" : "Aktifkan link"
                              }
                              className="min-w-[40px] min-h-[40px] rounded-xl border border-[var(--border-subtle)] flex items-center justify-center hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                            >
                              {link.is_active === 1 ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4 text-[var(--accent)]" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setEditingLink(link)}
                              aria-label={`Edit /${link.slug}`}
                              title="Edit"
                              className="min-w-[40px] min-h-[40px] rounded-xl border border-[var(--border-subtle)] flex items-center justify-center hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>

                            <a
                              href={`/${link.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Buka /${link.slug}`}
                              title="Buka link"
                              className="hidden sm:flex min-w-[40px] min-h-[40px] rounded-xl border border-[var(--border-subtle)] items-center justify-center hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>

                            {confirmDeleteId === link.id ? (
                              <button
                                type="button"
                                onClick={() => handleDelete(link.id)}
                                className="min-h-[40px] px-2.5 rounded-xl bg-[var(--danger)] text-white text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                              >
                                Hapus?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(link.id);
                                  setTimeout(
                                    () =>
                                      setConfirmDeleteId((cur) =>
                                        cur === link.id ? null : cur
                                      ),
                                    3000
                                  );
                                }}
                                aria-label={`Hapus /${link.slug}`}
                                title="Hapus"
                                className="min-w-[40px] min-h-[40px] rounded-xl border border-[var(--border-subtle)] text-[var(--danger)] flex items-center justify-center hover:bg-[var(--pastel-rose)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "analytics" && <AnalyticsView refreshKey={analyticsKey} />}

          {tab === "settings" && (
            <SettingsView username={username} onLogout={handleLogout} />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Nav: 3 Primary + "Semua" Menu */}
      <nav
        aria-label="Navigasi Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          <MobileNavButton
            active={tab === "links" && !mobileMenuOpen}
            onClick={() => {
              setTab("links");
              setMobileMenuOpen(false);
            }}
            icon={<Link2 className="w-5 h-5" />}
            label="Links"
          />
          <MobileNavButton
            active={tab === "analytics" && !mobileMenuOpen}
            onClick={() => {
              setTab("analytics");
              setAnalyticsKey((k) => k + 1);
              setMobileMenuOpen(false);
            }}
            icon={<BarChart3 className="w-5 h-5" />}
            label="Analytics"
          />
          <MobileNavButton
            active={createOpen}
            onClick={() => {
              setMobileMenuOpen(false);
              setCreateOpen(true);
            }}
            icon={<Plus className="w-5 h-5" />}
            label="Buat"
          />
          <MobileNavButton
            active={mobileMenuOpen || tab === "settings"}
            onClick={() => setMobileMenuOpen((v) => !v)}
            icon={<Menu className="w-5 h-5" />}
            label="Semua"
          />
        </div>
      </nav>

      {/* Mobile "Semua" Scrollable Drawer */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black/45"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="absolute bottom-16 inset-x-0 max-h-[70vh] overflow-y-auto rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Semua Fitur</h2>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--text-secondary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <ThemeSwitcher compact />
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setTab("settings");
                  setMobileMenuOpen(false);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-subtle)] text-sm font-medium flex items-center gap-2.5"
              >
                <Settings className="w-4 h-4 text-[var(--accent)]" />
                Pengaturan & Password
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--pastel-rose)] text-[var(--danger)] text-sm font-medium flex items-center gap-2.5"
              >
                <LogOut className="w-4 h-4" />
                Keluar ({username})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modals */}
      {createOpen && (
        <LinkModal
          mode="create"
          origin={origin}
          onClose={() => setCreateOpen(false)}
          onSaved={(created) => {
            setLinks((prev) => [created, ...prev]);
            setCreateOpen(false);
            setAnalyticsKey((k) => k + 1);
          }}
        />
      )}

      {editingLink && (
        <LinkModal
          mode="edit"
          initialLink={editingLink}
          origin={origin}
          onClose={() => setEditingLink(null)}
          onSaved={(updated) => {
            setLinks((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setEditingLink(null);
            setAnalyticsKey((k) => k + 1);
          }}
        />
      )}

      {qrLink && (
        <QrModal
          shortUrl={`${origin}/${qrLink.slug}`}
          slug={qrLink.slug}
          onClose={() => setQrLink(null)}
        />
      )}
    </div>
  );
}

function SidebarButton({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full min-h-[44px] px-3 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] ${
        active
          ? "bg-[var(--pastel-accent)] text-[var(--pastel-accent-text)] font-semibold"
          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
      }`}
    >
      <span className="flex items-center gap-2.5 truncate">
        {icon}
        {label}
      </span>
      {badge !== undefined && (
        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
          {badge}
        </span>
      )}
    </button>
  );
}

function MobileNavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] ${
        active ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
