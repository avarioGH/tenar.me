import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb, LinkRecord } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const summary = db
    .prepare(
      `SELECT
        COUNT(*) as totalLinks,
        COALESCE(SUM(clicks_count), 0) as totalClicks,
        COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) as activeLinks
       FROM links`
    )
    .get() as { totalLinks: number; totalClicks: number; activeLinks: number };

  const topLinks = db
    .prepare(
      `SELECT id, slug, title, destination_url, clicks_count, tag
       FROM links
       ORDER BY clicks_count DESC, created_at DESC
       LIMIT 5`
    )
    .all() as unknown as Pick<
    LinkRecord,
    "id" | "slug" | "title" | "destination_url" | "clicks_count" | "tag"
  >[];

  // Last 14 days click series
  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - 13);
  sinceDate.setHours(0, 0, 0, 0);

  const dailyRows = db
    .prepare(
      `SELECT substr(clicked_at, 1, 10) as day, COUNT(*) as count
       FROM click_events
       WHERE clicked_at >= ?
       GROUP BY day
       ORDER BY day ASC`
    )
    .all(sinceDate.toISOString()) as { day: string; count: number }[];

  const dailyMap = new Map(dailyRows.map((r) => [r.day, r.count]));
  const dailySeries: { day: string; label: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const isoDay = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });
    dailySeries.push({
      day: isoDay,
      label,
      count: dailyMap.get(isoDay) || 0,
    });
  }

  const devices = db
    .prepare(
      `SELECT device as name, COUNT(*) as count
       FROM click_events
       GROUP BY device
       ORDER BY count DESC`
    )
    .all() as { name: string; count: number }[];

  const referers = db
    .prepare(
      `SELECT referer as name, COUNT(*) as count
       FROM click_events
       GROUP BY referer
       ORDER BY count DESC
       LIMIT 6`
    )
    .all() as { name: string; count: number }[];

  return NextResponse.json({
    summary,
    topLinks,
    dailySeries,
    devices,
    referers,
  });
}
