"use client";

import { useEffect, useState } from "react";

const KEY = "fm-watchlist";

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function Bookmark({ id }: { id: string }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(read().includes(id)), [id]);

  return (
    <button
      type="button"
      aria-label={saved ? "Remove from watchlist" : "Save to watchlist"}
      aria-pressed={saved}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const list = read();
        const next = saved ? list.filter((x) => x !== id) : [...list, id];
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {}
        setSaved(!saved);
      }}
      className="shrink-0 rounded p-1 text-ink/70 transition hover:text-ink"
    >
      <svg viewBox="0 0 20 20" className="h-5 w-5" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <path d="M5 3h10v14l-5-3.5L5 17V3z" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
