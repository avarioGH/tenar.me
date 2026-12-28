import { NextRequest, NextResponse } from "next/server";
import { getLinkBySlug, isLinkExpired, recordClick } from "@/lib/links";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const link = getLinkBySlug(slug);

  if (!link) {
    return NextResponse.redirect(
      new URL(`/link-status?type=not-found&slug=${encodeURIComponent(slug)}`, request.url),
      307
    );
  }

  if (link.is_active !== 1) {
    return NextResponse.redirect(
      new URL(`/link-status?type=paused&slug=${encodeURIComponent(link.slug)}`, request.url),
      307
    );
  }

  if (isLinkExpired(link.expires_at)) {
    return NextResponse.redirect(
      new URL(`/link-status?type=expired&slug=${encodeURIComponent(link.slug)}`, request.url),
      307
    );
  }

  try {
    recordClick(
      link.id,
      request.headers.get("referer"),
      request.headers.get("user-agent")
    );
  } catch {
    // Never block redirect if analytics write fails
  }

  return NextResponse.redirect(link.destination_url, 307);
}
