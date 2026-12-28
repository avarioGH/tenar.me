import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb, LinkRecord } from "@/lib/db";
import { getLinkBySlug, isValidSlug, normalizeUrl } from "@/lib/links";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM links WHERE id = ?")
    .get(id) as unknown as LinkRecord | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Link tidak ditemukan." }, { status: 404 });
  }

  try {
    const body = await request.json();

    let nextDestination = existing.destination_url;
    if (typeof body.destinationUrl === "string") {
      const normalized = normalizeUrl(body.destinationUrl);
      if (!normalized) {
        return NextResponse.json(
          { error: "URL tujuan tidak valid." },
          { status: 400 }
        );
      }
      nextDestination = normalized;
    }

    let nextSlug = existing.slug;
    if (typeof body.slug === "string") {
      const candidate = body.slug.trim().replace(/^\/+/, "");
      if (candidate && candidate !== existing.slug) {
        if (!isValidSlug(candidate)) {
          return NextResponse.json(
            { error: "Format slug tidak valid atau memakai nama sistem." },
            { status: 400 }
          );
        }
        const conflict = getLinkBySlug(candidate);
        if (conflict && conflict.id !== id) {
          return NextResponse.json(
            { error: `Slug "/${candidate}" sudah digunakan.` },
            { status: 409 }
          );
        }
        nextSlug = candidate;
      }
    }

    const nextTitle =
      typeof body.title === "string"
        ? body.title.trim().slice(0, 120)
        : existing.title;
    const nextTag =
      typeof body.tag === "string" && body.tag.trim()
        ? body.tag.trim().slice(0, 32)
        : existing.tag;
    const nextIsActive =
      typeof body.isActive === "boolean"
        ? body.isActive
          ? 1
          : 0
        : existing.is_active;
    const nextExpiresAt =
      body.expiresAt === null
        ? null
        : typeof body.expiresAt === "string" && body.expiresAt.trim()
        ? new Date(body.expiresAt).toISOString()
        : body.expiresAt === ""
        ? null
        : existing.expires_at;

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE links
       SET slug = ?, destination_url = ?, title = ?, tag = ?, is_active = ?, expires_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      nextSlug,
      nextDestination,
      nextTitle,
      nextTag,
      nextIsActive,
      nextExpiresAt,
      now,
      id
    );

    const updated = db
      .prepare("SELECT * FROM links WHERE id = ?")
      .get(id) as unknown as LinkRecord;

    return NextResponse.json({ link: updated });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui shortlink." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const result = db.prepare("DELETE FROM links WHERE id = ?").run(id);
  if (result.changes === 0) {
    return NextResponse.json({ error: "Link tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
