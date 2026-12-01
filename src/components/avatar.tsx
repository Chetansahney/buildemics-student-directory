import { initials } from "@/lib/profile";

/** Deterministic soft tint per name so the grid isn't a wall of identical purple squares. */
const TINTS = [
  "bg-tint text-ink",
  "bg-[#dfe4e6] text-ink",
  "bg-ink text-white",
  "bg-white text-ink ring-1 ring-line ring-inset",
];

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const cls =
    size === "lg" ? "size-20 text-[26px] rounded-[22px]" : size === "sm" ? "size-9 text-[13px] rounded-[10px]" : "size-11 text-[15px] rounded-[12px]";
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center font-display font-semibold ${tintFor(name)} ${cls}`}>
      {initials(name)}
    </span>
  );
}

export function ResearcherBadge({ programme, compact }: { programme?: string | null; compact?: boolean }) {
  return (
    <span
      title={programme ? `Completed: ${programme}` : "Completed a Buildemics research programme"}
      className="inline-flex items-center gap-1 rounded-full bg-accent/[0.08] px-2 py-0.5 text-[12px] font-medium text-accent"
    >
      <svg viewBox="0 0 16 16" className="size-3" fill="currentColor" aria-hidden>
        <path d="M8 .8l2 4.3 4.6.6-3.4 3.2.9 4.6L8 11.2l-4.1 2.3.9-4.6L1.4 5.7 6 5.1 8 .8z" />
      </svg>
      {compact ? "Researcher" : "Buildemics Researcher"}
    </span>
  );
}
