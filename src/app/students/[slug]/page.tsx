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
    <article className="pb-6">
      <JsonLd data={profileJsonLd(p)} />

      <header className="border-b border-line bg-white">
        <div className="brand-gradient h-24 sm:h-32">
          <nav aria-label="Breadcrumb" className="mx-auto max-w-4xl px-4 pt-4 text-xs text-white/80 sm:px-6">
            <Link href="/" className="hover:text-white">← Student Directory</Link> <span aria-hidden>/</span> <span>{p.name}</span>
          </nav>
        </div>
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="-mt-12 rounded-3xl bg-white p-1.5 sm:-mt-16">
                <Avatar name={p.name} size="lg" />
              </div>
              <div className="min-w-0 pb-1">
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{p.name}</h1>
                {meta.length > 0 && <p className="mt-0.5 text-sm text-muted">{meta.join(" · ")}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ShareButton title={p.name} text={p.headline} />
              <a href={`/students/${p.slug}.md`} className="btn-ghost px-3 py-2 text-xs" title="Plain-text version for AI assistants">Markdown</a>
            </div>
          </div>
          {p.featured && (
            <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-lilac/60 bg-lavender px-4 py-3 text-sm">
              <ResearcherBadge programme={p.programme} />
              <span className="text-deep">Completed {p.programme || "a Buildemics research programme"} with a PhD mentor.</span>
            </div>
          )}
          <p className="pb-6 text-lg leading-relaxed text-ink">{p.headline}</p>
          {p.sample && (
            <p className="-mt-3 pb-5 text-xs text-muted">Sample profile: a fictional student created to demonstrate the directory.</p>
          )}
        </div>
      </header>

      <div className="mx-auto grid max-w-4xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-[1fr_16rem]">
        <div className="space-y-6">
          {p.bio && (
            <Section title="About">
              <p className="leading-relaxed text-ink/90">{p.bio}</p>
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
            <Section title="Awards & achievements">
              <ul className="space-y-2">
                {p.awards.map((a) => (
                  <li key={a} className="flex gap-2 text-ink/90">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-spark" aria-hidden /> {a}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <aside className="space-y-6">
          {p.skills.length > 0 && (
            <Section title="Skills">
              <div className="flex flex-wrap gap-1.5">
                {p.skills.map((s) => (
                  <Link key={s} href={`/?skill=${encodeURIComponent(s)}`} className="chip hover:bg-spark hover:text-white">
                    {s}
                  </Link>
                ))}
              </div>
            </Section>
          )}
          {p.subjects.length > 0 && (
            <Section title="Subjects">
              <div className="flex flex-wrap gap-1.5">
                {p.subjects.map((s) => (
                  <Link key={s} href={`/?subject=${encodeURIComponent(s)}`} className="chip bg-chalk text-ink hover:bg-spark hover:text-white">
                    {s}
                  </Link>
                ))}
              </div>
            </Section>
          )}
          {(p.links.length > 0 || p.contactEmail) && (
            <Section title="Links">
              <ul className="space-y-2 text-sm">
                {p.links.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} rel="nofollow noopener" target="_blank" className="font-medium text-spark hover:underline">
                      {l.label} ↗
                    </a>
                  </li>
                ))}
                {p.contactEmail && (
                  <li>
                    <a href={`mailto:${p.contactEmail}`} className="font-medium text-spark hover:underline">{p.contactEmail}</a>
                  </li>
                )}
              </ul>
            </Section>
          )}
          <p className="text-xs leading-relaxed text-muted">
            Published by {p.name.split(" ")[0]} with consent. Last updated{" "}
            <time dateTime={p.updatedAt.toISOString()}>{p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time>.
          </p>
        </aside>
      </div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="mb-3 text-xs font-bold tracking-wider text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Works({ items }: { items: WorkItem[] }) {
  return (
    <ul className="space-y-5">
      {items.map((w, i) => (
        <li key={`${w.title}-${i}`} className="border-l-2 border-lilac pl-4">
          <h3 className="font-semibold text-ink">
            {w.link ? (
              <a href={w.link} target="_blank" rel="nofollow noopener" className="hover:text-spark">
                {w.title} <span className="text-spark">↗</span>
              </a>
            ) : (
              w.title
            )}
          </h3>
          {(w.role || w.year) && <p className="text-xs text-muted">{[w.role, w.year].filter(Boolean).join(" · ")}</p>}
          {w.summary && <p className="mt-1.5 text-sm leading-relaxed text-ink/85">{w.summary}</p>}
          {w.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {w.tags.map((t) => (
                <span key={t} className="rounded-md bg-chalk px-2 py-0.5 text-[11px] text-muted">{t}</span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
