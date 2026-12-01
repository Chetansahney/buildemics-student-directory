import { initials } from "@/lib/profile";

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const cls = size === "lg" ? "size-20 text-2xl sm:size-24 sm:text-3xl" : size === "sm" ? "size-10 text-sm" : "size-14 text-lg";
  return (
    <span aria-hidden className={`brand-gradient grid shrink-0 place-items-center rounded-2xl font-bold text-white shadow-sm ${cls}`}>
      {initials(name)}
    </span>
  );
}

export function ResearcherBadge({ programme, compact }: { programme?: string | null; compact?: boolean }) {
  return (
    <span
      title={programme ? `Completed: ${programme}` : "Completed a Buildemics research programme"}
      className="inline-flex items-center gap-1 rounded-full bg-spark px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm"
    >
      <svg viewBox="0 0 20 20" className="size-3.5" fill="currentColor" aria-hidden>
        <path d="M10 1.5l2.4 4.9 5.4.8-3.9 3.8.9 5.4L10 13.9l-4.8 2.5.9-5.4L2.2 7.2l5.4-.8L10 1.5z" />
      </svg>
      {compact ? "Researcher" : "Buildemics Researcher"}
    </span>
  );
}
