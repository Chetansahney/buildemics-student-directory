import Link from "next/link";
import type { PublicProfile } from "@/lib/profile";
import { gradeLabel } from "@/lib/profile";
import { Avatar, ResearcherBadge } from "./avatar";

export function ProfileCard({ p }: { p: PublicProfile }) {
  const meta = [p.school, p.grade ? gradeLabel(p.grade) : ""].filter(Boolean).join(" · ");
  const highlight = p.research[0] ?? p.projects[0];
  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-line/80 bg-white p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-accent-soft/60 hover:shadow-lift focus-within:border-accent">
      <div className="flex items-start gap-3">
        <Avatar name={p.name} />
        <div className="min-w-0 flex-1 pt-0.5">
          <h3 className="truncate text-[16px] font-semibold text-ink">
            <Link href={`/students/${p.slug}`} className="after:absolute after:inset-0 after:rounded-2xl focus:outline-none">
              {p.name}
            </Link>
          </h3>
          {meta && <p className="truncate text-[13px] text-muted">{meta}</p>}
        </div>
      </div>

      {p.featured && (
        <div className="mt-3">
          <ResearcherBadge programme={p.programme} />
        </div>
      )}

      <p className="mt-3 line-clamp-2 text-[14px] leading-relaxed text-ink/85">{p.headline}</p>

      {highlight && (
        <p className="mt-3 line-clamp-1 border-l-2 border-accent-soft/70 pl-2.5 text-[13px] text-muted">
          <span className="text-subtle">{p.research[0] ? "Research" : "Project"} · </span>
          {highlight.title}
        </p>
      )}

      <div className="relative z-10 mt-auto flex flex-wrap gap-1.5 pt-4">
        {p.skills.slice(0, 3).map((s) => (
          <Link
            key={s}
            href={`/?skill=${encodeURIComponent(s)}`}
            className="tag transition-colors hover:border-accent/40 hover:text-accent"
            title={`Students skilled in ${s}`}
          >
            {s}
          </Link>
        ))}
        {p.skills.length > 3 && <span className="tag border-transparent text-subtle">+{p.skills.length - 3}</span>}
      </div>

      <span
        aria-hidden
        className="absolute top-5 right-5 text-subtle opacity-0 transition duration-200 group-hover:translate-x-0.5 group-hover:text-accent group-hover:opacity-100"
      >
        →
      </span>
    </article>
  );
}
