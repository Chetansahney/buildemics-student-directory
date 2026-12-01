"use client";

import { useState } from "react";

export function ShareButton({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        /* user cancelled – fall through to copy */
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const enc = (s: string) => encodeURIComponent(s);
  return (
    <div className="flex items-center gap-2">
      <button onClick={share} className="btn-primary px-4 py-2">
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11v4.5A1.5 1.5 0 005.5 17h9a1.5 1.5 0 001.5-1.5V11" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {copied ? "Link copied!" : "Share"}
      </button>
      <button
        className="btn-secondary px-3 py-2"
        aria-label="Share on LinkedIn"
        onClick={() =>
          window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${enc(window.location.href)}`, "_blank", "noopener")
        }
      >
        in
      </button>
    </div>
  );
}
