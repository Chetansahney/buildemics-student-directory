"use client";

import { useState } from "react";

export function TagInput({ label, values, onChange, max, placeholder }: { label: string; values: string[]; onChange: (v: string[]) => void; max: number; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const id = `tag-${label.replace(/\W+/g, "-").toLowerCase()}`;

  function add(raw: string) {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...values];
    for (const p of parts) if (!next.some((v) => v.toLowerCase() === p.toLowerCase()) && next.length < max) next.push(p);
    onChange(next);
    setDraft("");
  }

  return (
    <div>
      <label htmlFor={id} className="label">
        {label} <span className="font-normal normal-case">({values.length}/{max})</span>
      </label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white p-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
        {values.map((v) => (
          <span key={v} className="chip gap-1 pr-1.5">
            {v}
            <button type="button" aria-label={`Remove ${v}`} className="rounded-full px-1 text-accent-strong/60 hover:bg-white hover:text-red-600" onClick={() => onChange(values.filter((x) => x !== v))}>
              ×
            </button>
          </span>
        ))}
        {values.length < max && (
          <input
            id={id}
            className="min-w-32 flex-1 bg-transparent px-1 py-1 text-sm outline-none"
            value={draft}
            placeholder={values.length ? "" : placeholder}
            onChange={(e) => {
              if (e.target.value.endsWith(",")) add(e.target.value);
              else setDraft(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(draft);
              } else if (e.key === "Backspace" && !draft && values.length) {
                onChange(values.slice(0, -1));
              }
            }}
            onBlur={() => add(draft)}
          />
        )}
      </div>
    </div>
  );
}
