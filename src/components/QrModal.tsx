"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, X } from "lucide-react";

export function QrModal({
  shortUrl,
  slug,
  onClose,
}: {
  shortUrl: string;
  slug: string;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shortUrl, {
      width: 512,
      margin: 2,
      color: {
        dark: "#1f2421",
        light: "#f5f3ee",
      },
    }).then((url) => {
      if (active) setDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [shortUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 id="qr-modal-title" className="text-base font-semibold truncate">
            QR Code <span className="font-mono text-[var(--accent)]">/{slug}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal QR"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] p-4 flex items-center justify-center border border-[var(--border-subtle)] mb-4">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt={`QR Code untuk ${shortUrl}`}
              className="w-52 h-52 object-contain"
            />
          ) : (
            <div className="w-52 h-52 flex items-center justify-center text-xs text-neutral-500">
              Membuat QR...
            </div>
          )}
        </div>

        <p className="font-mono text-xs text-center text-[var(--text-secondary)] break-all mb-4">
          {shortUrl}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-medium flex items-center justify-center gap-1.5 hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[var(--accent)]" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Salin Link
              </>
            )}
          </button>
          <a
            href={dataUrl || "#"}
            download={`qr-${slug}.png`}
            className="min-h-[44px] px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <Download className="w-4 h-4" />
            Unduh PNG
          </a>
        </div>
      </div>
    </div>
  );
}
