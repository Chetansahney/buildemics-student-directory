import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/lib/directory";
import { profileDescription, profileJsonLd } from "@/lib/seo";
import { gradeLabel, type WorkItem } from "@/lib/profile";
import { Avatar, ResearcherBadge } from "@/components/avatar";
import { JsonLd } from "@/components/json-ld";
import { ShareButton } from "@/components/share-button";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) return { title: "Profile not found", robots: { index: false } };
  const description = profileDescription(p);
  return {
    title: `${p.name}${p.featured ? " · Buildemics Researcher" : ""}`,
    description,
    alternates: { canonical: `/students/${p.slug}`, types: { "text/markdown": `/students/${p.slug}.md` } },
    openGraph: { type: "profile", title: `${p.name} – Buildemics student`, description, url: `/students/${p.slug}` },
    twitter: { card: "summary_large_image", title: p.name, description },
    keywords: [...p.subjects, ...p.skills],
  };
}

export default async function StudentPage({ params }: Props) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) notFound();

  const meta = [p.school, p.grade && gradeLabel(p.grade), p.location].filter(Boolean);

  return (
    <article className="mx-auto max-w-5xl px-5 pt-8 sm:px-8 sm:pt-12">
      <JsonLd data={profileJsonLd(p)} />

      <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
        <Link href="/" className="transition-colors hover:text-ink">← All students</Link>
      </nav>

      <header className="mt-8 border-b border-line/70 pb-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-5">
            <Avatar name={p.name} size="lg" />
            <div className="min-w-0 pt-1">
              {p.featured && (
                <div className="mb-2">
                  <ResearcherBadge programme={p.programme} />
                </div>
              )}
              <h1 className="text-[30px] font-semibold text-ink sm:text-[40px]">{p.name}</h1>
              {meta.length > 0 && <p className="mt-1.5 text-[14px] text-muted">{meta.join(" · ")}</p>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <ShareButton title={p.name} text={p.headline} />
            <a href={`/students/${p.slug}.md`} className="btn-ghost" title="Plain-text version for AI assistants">.md</a>
          </div>
        </div>
        <p className="mt-7 max-w-3xl font-display text-[20px] leading-snug font-medium text-ink/90 sm:text-[24px]">{p.headline}</p>
        {p.featured && (
          <p className="mt-3 text-[14px] text-muted">
            Completed <span className="text-ink">{p.programme || "a Buildemics research programme"}</span> with a PhD mentor.
          </p>
        )}
        {p.sample && <p className="mt-3 text-[12px] text-subtle">Sample profile: a fictional student created to demonstrate the directory.</p>}
      </header>

      <div className="grid gap-12 py-10 md:grid-cols-[1fr_15rem] md:gap-16">
        <div className="min-w-0 space-y-12">
          {p.bio && (
            <Section title="About">
              <p className="max-w-2xl text-[16px] leading-[1.7] text-ink/85">{p.bio}</p>
            </Section>
          )}
          {p.research.length > 0 && (
            <Section title="Research">
              <Works items={p.research} />
            </Section>
          )}
          {p.projects.length > 0 && (
            <Section title="Projects">
              <Works items={p.projects} />
            </Section>
          )}
          {p.awards.length > 0 && (
            <Section title="Awards">
              <ul className="space-y-2.5">
                {p.awards.map((a) => (
                  <li key={a} className="flex gap-3 text-[15px] text-ink/85">
                    <span className="mt-[9px] size-1 shrink-0 rounded-full bg-accent" aria-hidden /> {a}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <aside className="space-y-9 md:border-l md:border-line/70 md:pl-8">
          {p.skills.length > 0 && (
            <Section title="Skills">
              <div className="flex flex-wrap gap-1.5">
                {p.skills.map((s) => (
                  <Link key={s} href={`/?skill=${encodeURIComponent(s)}`} className="tag transition-colors hover:border-accent/40 hover:text-accent">
                    {s}
                  </Link>
                ))}
              </div>
            </Section>
          )}
          {p.subjects.length > 0 && (
            <Section title="Subjects">
              <ul className="space-y-1.5 text-[14px]">
                {p.subjects.map((s) => (
                  <li key={s}>
                    <Link href={`/?subject=${encodeURIComponent(s)}`} className="text-ink/85 transition-colors hover:text-accent">
                      {s}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {(p.links.length > 0 || p.contactEmail) && (
            <Section title="Links">
              <ul className="space-y-1.5 text-[14px]">
                {p.links.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} rel="nofollow noopener" target="_blank" className="text-accent hover:underline">
                      {l.label} <span aria-hidden>↗</span>
                    </a>
                  </li>
                ))}
                {p.contactEmail && (
                  <li>
                    <a href={`mailto:${p.contactEmail}`} className="break-all text-accent hover:underline">{p.contactEmail}</a>
                  </li>
                )}
              </ul>
            </Section>
          )}
          <p className="text-[12px] leading-relaxed text-subtle">
            Published with the student&apos;s consent. Updated{" "}
            <time dateTime={p.updatedAt.toISOString()}>{p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time>.
          </p>
        </aside>
      </div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="eyebrow mb-4">{title}</h2>
      {children}
    </section>
  );
}

function Works({ items }: { items: WorkItem[] }) {
  return (
    <ul className="divide-y divide-line/70">
      {items.map((w, i) => (
        <li key={`${w.title}-${i}`} className="py-5 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-[17px] font-semibold text-ink">
              {w.link ? (
                <a href={w.link} target="_blank" rel="nofollow noopener" className="transition-colors hover:text-accent">
                  {w.title} <span className="text-accent" aria-hidden>↗</span>
                </a>
              ) : (
                w.title
              )}
            </h3>
            {w.year && <span className="text-[13px] text-subtle tabular">{w.year}</span>}
          </div>
          {w.role && <p className="mt-0.5 text-[13px] text-muted">{w.role}</p>}
          {w.summary && <p className="mt-2 max-w-2xl text-[15px] leading-[1.65] text-ink/80">{w.summary}</p>}
          {w.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {w.tags.map((t) => (
                <span key={t} className="tag">{t}</span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
