"use client";

import { useState } from "react";

export function Tabs({ tabs }: { tabs: { id: string; label: string; count?: number; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]!.id);
  return (
    <div>
      <div role="tablist" className="no-scrollbar sticky top-[103px] z-10 flex gap-6 overflow-x-auto border-b border-line bg-white md:justify-center">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={`shrink-0 border-b-2 py-4 text-[15px] font-medium uppercase tracking-wide transition ${
              active === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.count != null && <span className="ml-1.5 text-muted">{t.count}</span>}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" hidden={active !== t.id} className="py-10">
          {t.content}
        </div>
      ))}
    </div>
  );
}
