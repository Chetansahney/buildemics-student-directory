"use client";

import { useState, useTransition } from "react";
import { reindexAll, setFeatured } from "@/app/actions/admin";

export function FeatureRow({ id, featured, programme }: { id: string; featured: boolean; programme: string }) {
  const [on, setOn] = useState(featured);
  const [prog, setProg] = useState(programme || "Research Programme 2026");
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);

  function commit(nextOn: boolean) {
    setOn(nextOn);
    setSaved(false);
    start(async () => {
      await setFeatured(id, nextOn, prog);
      setSaved(true);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex cursor-pointer items-center gap-2">
        <input type="checkbox" className="size-4 accent-accent" checked={on} disabled={pending} onChange={(e) => commit(e.target.checked)} />
        <span className={on ? "font-semibold text-accent" : "text-muted"}>{on ? "Featured" : "Not featured"}</span>
      </label>
      {on && (
        <>
          <input className="input w-56 py-1.5" value={prog} onChange={(e) => setProg(e.target.value)} aria-label="Programme name" />
          <button className="btn-secondary px-3 py-1.5" disabled={pending} onClick={() => commit(true)}>Save</button>
        </>
      )}
      {saved && !pending && <span className="text-xs text-emerald-700">Saved</span>}
    </div>
  );
}

export function ReindexButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="text-right">
      <button
        className="btn-secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await reindexAll();
            setMsg(r.error ? r.error : `Re-embedded ${r.updated} profiles for semantic search.`);
          })
        }
      >
        {pending ? "Indexing…" : "Rebuild semantic index"}
      </button>
      {msg && <p className="mt-1 text-xs text-muted">{msg}</p>}
    </div>
  );
}
