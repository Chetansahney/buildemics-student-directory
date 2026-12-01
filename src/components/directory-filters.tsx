"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%239aa1a4' stroke-width='1.5'/%3E%3C/svg%3E")`;

type Facets = { skills: string[]; subjects: string[]; grades: string[] };

export function DirectoryFilters({ facets }: { facets: Facets }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const urlQ = params.get("q") ?? "";

  // Keep the box in sync when the URL changes elsewhere (e.g. a "Try:" link)
  const [lastUrlQ, setLastUrlQ] = useState(urlQ);
  if (urlQ !== lastUrlQ) {
    setLastUrlQ(urlQ);
    setQ(urlQ);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    startTransition(() => router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false }));
  }

  function onQuery(v: string) {
    setQ(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update("q", v.trim()), 400);
  }

  const active = ["q", "skill", "subject", "grade", "featured"].some((k) => params.get(k));

  return (
    <form
      action="/"
      method="get"
      role="search"
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        clearTimeout(timer.current);
        update("q", q.trim());
      }}
    >
      <div className="relative">
        <svg className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-subtle" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <circle cx="9" cy="9" r="6" />
          <path d="M14 14l4 4" strokeLinecap="round" />
        </svg>
        <input
          name="q"
          value={q}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Try &quot;students who did climate research&quot;"
          aria-label="Search students"
          className="h-12 w-full rounded-full border border-line/80 bg-white pr-24 pl-11 text-[15px] text-ink shadow-card transition placeholder:text-subtle hover:border-ink/20 focus:border-accent focus:ring-[3px] focus:ring-accent/10 focus:outline-none"
        />
        {pending && <span className="absolute top-1/2 right-4 -translate-y-1/2 text-[12px] text-subtle">Searching…</span>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Select label="Skill" name="skill" value={params.get("skill") ?? ""} options={facets.skills} onChange={(v) => update("skill", v)} />
        <Select label="Subject" name="subject" value={params.get("subject") ?? ""} options={facets.subjects} onChange={(v) => update("subject", v)} />
        <Select label="Grade" name="grade" value={params.get("grade") ?? ""} options={facets.grades} onChange={(v) => update("grade", v)} />
        <label
          className={`btn h-8 cursor-pointer border px-3 text-[13px] ${
            params.get("featured") ? "border-accent/30 bg-accent/[0.08] text-accent" : "border-line/80 bg-white text-muted hover:border-ink/20 hover:text-ink"
          }`}
        >
          <input
            type="checkbox"
            name="featured"
            value="1"
            className="sr-only"
            checked={!!params.get("featured")}
            onChange={(e) => update("featured", e.target.checked ? "1" : "")}
          />
          ★ Researchers only
        </label>
        {active && (
          <button
            type="button"
            className="btn-ghost h-8 px-3 text-[13px]"
            onClick={() => {
              setQ("");
              startTransition(() => router.replace(pathname, { scroll: false }));
            }}
          >
            Clear all
          </button>
        )}
        <noscript>
          <button className="btn-primary" type="submit">Search</button>
        </noscript>
      </div>
    </form>
  );
}

function Select({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  const opts = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <select
      name={name}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-8 max-w-[11rem] cursor-pointer appearance-none rounded-full border bg-[length:10px] bg-[right_0.7rem_center] bg-no-repeat pr-7 pl-3 text-[13px] transition-colors focus:ring-[3px] focus:ring-accent/10 focus:outline-none ${
        value ? "border-accent/30 bg-accent/[0.08] text-accent" : "border-line/80 bg-white text-muted hover:border-ink/20 hover:text-ink"
      }`}
      style={{ backgroundImage: CHEVRON }}
    >
      <option value="">{label}</option>
      {opts.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}
