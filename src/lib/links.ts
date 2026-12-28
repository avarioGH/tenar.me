import crypto from "node:crypto";
import { getDb, LinkRecord, RESERVED_SLUGS } from "./db";

const BASE62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function generateSlug(length = 5): string {
  const bytes = crypto.randomBytes(length);
  let slug = "";
  for (let i = 0; i < length; i++) {
    slug += BASE62[bytes[i] % BASE62.length];
  }
  return slug;
}

export function isValidSlug(slug: string): boolean {
  if (!slug || slug.length < 1 || slug.length > 64) return false;
  if (RESERVED_SLUGS.has(slug.toLowerCase())) return false;
  return /^[a-zA-Z0-9_-]+$/.test(slug);
}

export function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function parseUserAgent(ua: string | null): {
  device: string;
  browser: string;
} {
  if (!ua) return { device: "Desktop", browser: "Other" };
  const lower = ua.toLowerCase();

  let device = "Desktop";
  if (/bot|crawl|spider|slurp|curl|wget|python/i.test(lower)) {
    device = "Bot";
  } else if (/ipad|tablet|playbook|silk/i.test(lower)) {
    device = "Tablet";
  } else if (/mobile|iphone|ipod|android.*mobile|windows phone/i.test(lower)) {
    device = "Mobile";
  }

  let browser = "Other";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("opr/") || lower.includes("opera")) browser = "Opera";
  else if (lower.includes("chrome/") && !lower.includes("edg/")) browser = "Chrome";
  else if (lower.includes("safari/") && !lower.includes("chrome/")) browser = "Safari";
  else if (lower.includes("firefox/")) browser = "Firefox";

  return { device, browser };
}

export function parseRefererDomain(referer: string | null): string {
  if (!referer) return "Direct";
  try {
    const url = new URL(referer);
    return url.hostname.replace(/^www\./, "") || "Direct";
  } catch {
    return "Direct";
  }
}

export function listLinks(params?: {
  q?: string;
  tag?: string;
  status?: "all" | "active" | "paused" | "expired";
}): LinkRecord[] {
  const db = getDb();
  const rows = (
    db
      .prepare("SELECT * FROM links ORDER BY created_at DESC")
      .all() as unknown as LinkRecord[]
  ).map((row) => ({ ...row }));

  const now = Date.now();
  return rows.filter((row) => {
    if (params?.tag && params.tag !== "All" && row.tag !== params.tag) {
      return false;
    }
    const isExpired = row.expires_at ? new Date(row.expires_at).getTime() < now : false;
    if (params?.status === "active" && (row.is_active !== 1 || isExpired)) {
      return false;
    }
    if (params?.status === "paused" && row.is_active !== 0) {
      return false;
    }
    if (params?.status === "expired" && !isExpired) {
      return false;
    }
    if (params?.q) {
      const q = params.q.toLowerCase();
      const match =
        row.slug.toLowerCase().includes(q) ||
        row.destination_url.toLowerCase().includes(q) ||
        row.title.toLowerCase().includes(q) ||
        row.tag.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
}

export function isLinkExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt).getTime() < Date.now();
}

export function getLinkBySlug(slug: string): LinkRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM links WHERE slug = ? COLLATE NOCASE")
    .get(slug) as unknown as LinkRecord | undefined;
  return row ? { ...row } : null;
}

export function recordClick(
  linkId: string,
  refererHeader: string | null,
  userAgentHeader: string | null
): void {
  const db = getDb();
  const now = new Date().toISOString();
  const referer = parseRefererDomain(refererHeader);
  const { device, browser } = parseUserAgent(userAgentHeader);

  db.prepare(
    "UPDATE links SET clicks_count = clicks_count + 1 WHERE id = ?"
  ).run(linkId);

  db.prepare(
    `INSERT INTO click_events (link_id, clicked_at, referer, device, browser)
     VALUES (?, ?, ?, ?, ?)`
  ).run(linkId, now, referer, device, browser);
}
