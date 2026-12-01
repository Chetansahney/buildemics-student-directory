"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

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
        <svg className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <circle cx="9" cy="9" r="6" />
          <path d="M14 14l4 4" strokeLinecap="round" />
        </svg>
        <input
          name="q"
          value={q}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Try &quot;students who did climate research&quot;"
          aria-label="Search students"
          className="input h-13 rounded-2xl pr-24 pl-12 text-base shadow-sm"
        />
        {pending && <span className="absolute top-1/2 right-4 -translate-y-1/2 text-xs text-muted">Searching…</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select label="Skill" name="skill" value={params.get("skill") ?? ""} options={facets.skills} onChange={(v) => update("skill", v)} />
        <Select label="Subject" name="subject" value={params.get("subject") ?? ""} options={facets.subjects} onChange={(v) => update("subject", v)} />
        <Select label="Grade" name="grade" value={params.get("grade") ?? ""} options={facets.grades} onChange={(v) => update("grade", v)} />
        <label
          className={`btn cursor-pointer border px-3.5 py-2 ${
            params.get("featured") ? "border-spark bg-spark text-white" : "border-line bg-white text-ink hover:border-spark"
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
          ★ Buildemics Researchers
        </label>
        {active && (
          <button
            type="button"
            className="btn-ghost px-3 py-2"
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
      className={`max-w-[11rem] rounded-full border px-3.5 py-2 text-sm font-medium focus:ring-2 focus:ring-spark/20 focus:outline-none ${
        value ? "border-spark bg-lavender text-deep" : "border-line bg-white text-ink hover:border-spark"
      }`}
    >
      <option value="">{label}: any</option>
      {opts.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}
