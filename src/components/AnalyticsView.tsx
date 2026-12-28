"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Globe, Link2, MousePointerClick, Smartphone } from "lucide-react";

interface AnalyticsData {
  summary: {
    totalLinks: number;
    totalClicks: number;
    activeLinks: number;
  };
  topLinks: {
    id: string;
    slug: string;
    title: string;
    destination_url: string;
    clicks_count: number;
    tag: string;
  }[];
  dailySeries: {
    day: string;
    label: string;
    count: number;
  }[];
  devices: { name: string; count: number }[];
  referers: { name: string; count: number }[];
}

const fmt = new Intl.NumberFormat("id-ID");

export function AnalyticsView({ refreshKey }: { refreshKey: number }) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/analytics");
        if (!res.ok) throw new Error("Gagal memuat analitik");
        const json = (await res.json()) as AnalyticsData;
        if (active) {
          setData(json);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Terjadi kesalahan");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse"
            />
          ))}
        </div>
        <div className="h-56 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-[var(--danger)]/30 bg-[var(--pastel-rose)] p-5 text-sm text-[var(--danger)]">
        {error || "Data analitik tidak tersedia."}
      </div>
    );
  }

  const maxDaily = Math.max(1, ...data.dailySeries.map((d) => d.count));

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard
          label="Total Shortlink"
          value={fmt.format(data.summary.totalLinks)}
          icon={<Link2 className="w-4 h-4 text-[var(--pastel-accent-text)]" />}
          tint="bg-[var(--pastel-accent)]"
        />
        <KpiCard
          label="Total Klik"
          value={fmt.format(data.summary.totalClicks)}
          icon={<MousePointerClick className="w-4 h-4 text-[var(--pastel-mint-text)]" />}
          tint="bg-[var(--pastel-mint)]"
        />
        <KpiCard
          label="Link Aktif"
          value={fmt.format(data.summary.activeLinks)}
          icon={<BarChart3 className="w-4 h-4 text-[var(--pastel-amber-text)]" />}
          tint="bg-[var(--pastel-amber)]"
        />
      </div>

      {/* 14-day click chart */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold">Aktivitas Klik (14 Hari Terakhir)</h2>
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {fmt.format(
              data.dailySeries.reduce((acc, d) => acc + d.count, 0)
            )}{" "}
            klik
          </span>
        </div>

        <div className="h-44 flex items-end gap-1.5 sm:gap-2 pt-4">
          {data.dailySeries.map((item) => {
            const pct = Math.round((item.count / maxDaily) * 100);
            return (
              <div
                key={item.day}
                className="flex-1 min-w-0 flex flex-col items-center gap-1.5 h-full justify-end group"
              >
                <span className="font-mono text-[10px] text-[var(--text-secondary)] opacity-0 group-hover:opacity-100 transition-opacity">
                  {item.count}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    title={`${item.label}: ${item.count} klik`}
                    style={{ height: `${Math.max(item.count > 0 ? 10 : 4, pct)}%` }}
                    className={`w-full rounded-t-md transition-all ${
                      item.count > 0
                        ? "bg-[var(--accent-neon)]"
                        : "bg-[var(--bg-subtle)]"
                    }`}
                  />
                </div>
                <span className="text-[10px] font-mono text-[var(--text-secondary)] truncate w-full text-center">
                  {item.day.slice(8)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Links + Devices + Referers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 min-w-0">
          <h2 className="text-sm font-semibold mb-3">Link Terpopuler</h2>
          {data.topLinks.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
              Belum ada data klik. Bagikan shortlink pertamamu untuk melihat statistik.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {data.topLinks.map((link) => (
                <li
                  key={link.id}
                  className="py-2.5 flex items-center justify-between gap-3 min-w-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-semibold text-[var(--accent)] truncate">
                        /{link.slug}
                      </span>
                      {link.title && (
                        <span className="text-xs text-[var(--text-primary)] truncate">
                          {link.title}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      {link.destination_url}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)]">
                    {fmt.format(link.clicks_count)} klik
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-5 min-w-0">
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-1.5 mb-3">
              <Smartphone className="w-4 h-4 text-[var(--accent)]" />
              Perangkat
            </h2>
            {data.devices.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">Belum ada data.</p>
            ) : (
              <div className="space-y-2">
                {data.devices.map((d) => (
                  <div
                    key={d.name}
                    className="flex items-center justify-between text-xs gap-2"
                  >
                    <span className="truncate">{d.name}</span>
                    <span className="font-mono text-[var(--text-secondary)] shrink-0">
                      {fmt.format(d.count)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4">
            <h2 className="text-sm font-semibold flex items-center gap-1.5 mb-3">
              <Globe className="w-4 h-4 text-[var(--accent)]" />
              Sumber Referrer
            </h2>
            {data.referers.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">Belum ada data.</p>
            ) : (
              <div className="space-y-2">
                {data.referers.map((r) => (
                  <div
                    key={r.name}
                    className="flex items-center justify-between text-xs gap-2"
                  >
                    <span className="truncate font-mono">{r.name}</span>
                    <span className="font-mono text-[var(--text-secondary)] shrink-0">
                      {fmt.format(r.count)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
  tint,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tint: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-between gap-3 min-w-0">
      <div className="min-w-0">
        <p className="text-xs text-[var(--text-secondary)] truncate">{label}</p>
        <p className="text-2xl font-semibold font-mono tracking-tight mt-1 truncate">
          {value}
        </p>
      </div>
      <div
        className={`w-10 h-10 rounded-xl ${tint} flex items-center justify-center shrink-0`}
      >
        {icon}
      </div>
    </div>
  );
}
