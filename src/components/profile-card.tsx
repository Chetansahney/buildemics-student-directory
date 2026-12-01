import Link from "next/link";
import type { PublicProfile } from "@/lib/profile";
import { gradeLabel } from "@/lib/profile";
import { Avatar, ResearcherBadge } from "./avatar";

export function ProfileCard({ p }: { p: PublicProfile }) {
  const meta = [p.school, p.grade ? gradeLabel(p.grade) : ""].filter(Boolean).join(" · ");
  const highlight = p.research[0] ?? p.projects[0];
  return (
    <article
      className={`group relative flex h-full flex-col rounded-2xl border bg-white p-5 transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_32px_-12px_rgba(92,31,208,0.35)] focus-within:ring-2 focus-within:ring-spark ${
        p.featured ? "border-lilac/70" : "border-line hover:border-lilac"
      }`}
    >
      {p.featured && <div className="brand-gradient absolute inset-x-0 top-0 h-1 rounded-t-2xl" aria-hidden />}
      <div className="flex items-start gap-3.5">
        <Avatar name={p.name} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-ink">
            <Link href={`/students/${p.slug}`} className="after:absolute after:inset-0 after:rounded-2xl focus:outline-none">
              {p.name}
            </Link>
          </h3>
          {meta && <p className="truncate text-xs text-muted">{meta}</p>}
          {p.featured && (
            <div className="mt-1.5">
              <ResearcherBadge programme={p.programme} />
            </div>
          )}
        </div>
      </div>

      <p className="mt-3.5 line-clamp-2 text-sm leading-relaxed text-ink/90">{p.headline}</p>

      {highlight && (
        <div className="mt-3 rounded-xl bg-lavender/70 px-3 py-2">
          <p className="text-[11px] font-semibold tracking-wide text-spark uppercase">{p.research[0] ? "Research" : "Project"}</p>
          <p className="line-clamp-1 text-sm font-medium text-ink">{highlight.title}</p>
        </div>
      )}

      <div className="relative z-10 mt-auto flex flex-wrap gap-1.5 pt-4">
        {p.skills.slice(0, 4).map((s) => (
          <Link key={s} href={`/?skill=${encodeURIComponent(s)}`} className="chip hover:bg-spark hover:text-white" title={`Students skilled in ${s}`}>
            {s}
          </Link>
        ))}
        {p.skills.length > 4 && <span className="chip bg-chalk text-muted">+{p.skills.length - 4}</span>}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3 text-xs text-muted">
        <span>
          {p.research.length} research · {p.projects.length} project{p.projects.length === 1 ? "" : "s"}
        </span>
        <span className="font-semibold text-spark transition group-hover:translate-x-0.5">View profile →</span>
      </div>
    </article>
  );
}
