import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb, LinkRecord } from "@/lib/db";
import {
  generateSlug,
  getLinkBySlug,
  isValidSlug,
  listLinks,
  normalizeUrl,
} from "@/lib/links";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || undefined;
  const tag = searchParams.get("tag") || undefined;
  const status = (searchParams.get("status") || "all") as
    | "all"
    | "active"
    | "paused"
    | "expired";

  const links = listLinks({ q, tag, status });
  return NextResponse.json({ links });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rawUrl =
      typeof body.destinationUrl === "string" ? body.destinationUrl : "";
    const destinationUrl = normalizeUrl(rawUrl);
    if (!destinationUrl) {
      return NextResponse.json(
        { error: "URL tujuan tidak valid. Pastikan formatnya benar (mis. https://example.com)." },
        { status: 400 }
      );
    }

    let slug =
      typeof body.slug === "string"
        ? body.slug.trim().replace(/^\/+/, "")
        : "";
    if (slug) {
      if (!isValidSlug(slug)) {
        return NextResponse.json(
          {
            error:
              "Slug hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_), dan tidak boleh memakai nama sistem.",
          },
          { status: 400 }
        );
      }
      if (getLinkBySlug(slug)) {
        return NextResponse.json(
          { error: `Slug "/${slug}" sudah digunakan.` },
          { status: 409 }
        );
      }
    } else {
      // Auto-generate unique slug
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = generateSlug(5);
        if (!getLinkBySlug(candidate)) {
          slug = candidate;
          break;
        }
      }
      if (!slug) {
        slug = generateSlug(7);
      }
    }

    const title =
      typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    const tag =
      typeof body.tag === "string" && body.tag.trim()
        ? body.tag.trim().slice(0, 32)
        : "General";
    let expiresAt: string | null = null;
    if (typeof body.expiresAt === "string" && body.expiresAt.trim()) {
      const parsedDate = new Date(body.expiresAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { error: "Format tanggal kedaluwarsa tidak valid." },
          { status: 400 }
        );
      }
      expiresAt = parsedDate.toISOString();
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const db = getDb();

    db.prepare(
      `INSERT INTO links (id, slug, destination_url, title, tag, is_active, expires_at, clicks_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, 0, ?, ?)`
    ).run(id, slug, destinationUrl, title, tag, expiresAt, now, now);

    const created = db
      .prepare("SELECT * FROM links WHERE id = ?")
      .get(id) as unknown as LinkRecord;

    return NextResponse.json({ link: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal membuat shortlink." },
      { status: 400 }
    );
  }
}
