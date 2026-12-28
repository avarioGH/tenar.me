import Link from "next/link";

export const instant = false;

export default async function LinkStatusPage(props: {
  searchParams: Promise<{ type?: string; slug?: string }>;
}) {
  const { type = "not-found", slug = "" } = await props.searchParams;

  const content =
    type === "paused"
      ? {
          code: "PAUSED",
          title: "Shortlink sedang dijeda",
          description: `Tautan "/${slug}" untuk sementara dinonaktifkan oleh pemiliknya.`,
        }
      : type === "expired"
      ? {
          code: "EXPIRED",
          title: "Shortlink sudah kedaluwarsa",
          description: `Masa aktif tautan "/${slug}" telah berakhir.`,
        }
      : {
          code: "404",
          title: "Shortlink tidak ditemukan",
          description: `Tautan "/${slug}" belum terdaftar atau sudah dihapus oleh pemiliknya.`,
        };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 shadow-sm text-center">
        <div className="inline-flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--pastel-mint)] px-3 py-1 font-mono text-xs font-semibold tracking-wider text-[var(--accent)] mb-4">
          {content.code}
        </div>
        <h1 className="text-xl font-semibold tracking-tight mb-2">
          {content.title}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6 break-words">
          {content.description}
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          Ke Halaman Utama tenar.me
        </Link>
      </div>
    </main>
  );
}
