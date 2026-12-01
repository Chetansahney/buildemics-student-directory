import Link from "next/link";
import { Suspense } from "react";
import { searchDirectory } from "@/lib/directory";
import { ProfileCard } from "@/components/profile-card";
import { DirectoryFilters } from "@/components/directory-filters";
import { JsonLd } from "@/components/json-ld";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function DirectoryPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const filters = {
    q: one(sp.q),
    skill: one(sp.skill),
    subject: one(sp.subject),
    grade: one(sp.grade),
    featured: one(sp.featured) === "1",
  };
  const { results, facets, total, mode } = await searchDirectory(filters);
  const filtering = !!(filters.q || filters.skill || filters.subject || filters.grade || filters.featured);
  const featured = results.filter((p) => p.featured);
  const others = results.filter((p) => !p.featured);
  const base = siteUrl();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: SITE_NAME,
          description: SITE_DESCRIPTION,
          url: base,
          publisher: { "@type": "EducationalOrganization", name: "Buildemics", url: "https://buildemics.com" },
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: results.length,
            itemListElement: results.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${base}/students/${p.slug}`,
              name: p.name,
            })),
          },
        }}
      />

      <section className="mx-auto max-w-6xl px-5 pt-14 pb-10 sm:px-8 sm:pt-20">
        <p className="eyebrow">Student directory · {total} profiles</p>
        <h1 className="mt-4 max-w-2xl text-[34px] font-semibold text-ink sm:text-[52px] sm:leading-[1.05]">
          School students doing <span className="text-subtle">real research.</span>
        </h1>
        <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-muted sm:text-[17px]">
          See what Buildemics students have researched and built with PhD mentors. Search by skill, subject, grade or project.
        </p>

        <div className="mt-9 max-w-3xl">
          <Suspense>
            <DirectoryFilters facets={facets} />
          </Suspense>
          {!filtering && (
            <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-2 text-[13px] text-muted">
              <span className="mr-1 text-subtle">Try</span>
              {["climate research", "machine learning", "brain", "robotics", "health"].map((t) => (
                <Link key={t} href={`/?q=${encodeURIComponent(t)}`} className="rounded-full px-2.5 py-1 transition-colors hover:bg-white hover:text-accent">
                  {t}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {filtering && (
          <p className="mb-5 text-[13px] text-muted tabular" aria-live="polite">
            {results.length} {results.length === 1 ? "student" : "students"}
            {filters.q && mode === "semantic" && <span className="text-subtle"> · ranked by meaning</span>}
            {filters.q && mode === "keyword" && <span className="text-subtle"> · matched on topics and related concepts</span>}
          </p>
        )}

        {results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line px-6 py-16 text-center">
            <p className="font-display text-[18px] font-semibold">No students match that yet</p>
            <p className="mt-1 text-[14px] text-muted">Try a broader topic, or clear the filters.</p>
            <Link href="/" className="btn-secondary mt-5">Clear filters</Link>
          </div>
        ) : filtering ? (
          <Grid items={results} />
        ) : (
          <div className="space-y-14">
            {featured.length > 0 && (
              <section aria-labelledby="featured-h">
                <SectionHead id="featured-h" title="Buildemics Researchers" note="Completed a research programme with a Buildemics PhD mentor" />
                <Grid items={featured} />
              </section>
            )}
            {others.length > 0 && (
              <section aria-labelledby="all-h">
                <SectionHead id="all-h" title="All students" />
                <Grid items={others} />
              </section>
            )}
          </div>
        )}

        <section className="mt-20 flex flex-col items-start justify-between gap-6 rounded-3xl bg-accent-strong px-7 py-9 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-[22px] font-semibold">Are you a student?</h2>
            <p className="mt-1.5 max-w-md text-[15px] text-white/70">
              Upload your resume, AI drafts your profile, you choose what goes public. Takes about two minutes.
            </p>
          </div>
          <Link href="/signup" className="btn shrink-0 bg-white px-5 text-accent-strong hover:bg-tint">
            Create your profile
          </Link>
        </section>
      </div>
    </>
  );
}

function SectionHead({ id, title, note }: { id: string; title: string; note?: string }) {
  return (
    <div className="mb-5 flex flex-col gap-0.5 border-b border-line/70 pb-3 sm:flex-row sm:items-baseline sm:justify-between">
      <h2 id={id} className="text-[18px] font-semibold">
        {title}
      </h2>
      {note && <p className="text-[13px] text-muted">{note}</p>}
    </div>
  );
}

function Grid({ items }: { items: Awaited<ReturnType<typeof searchDirectory>>["results"] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((p) => (
        <li key={p.slug}>
          <ProfileCard p={p} />
        </li>
      ))}
    </ul>
  );
}
