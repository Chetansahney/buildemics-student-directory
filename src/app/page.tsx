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

      <section className="relative overflow-hidden border-b border-line bg-white">
        <div className="pointer-events-none absolute -top-40 -right-32 size-[28rem] rounded-full bg-lilac/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-48 -left-40 size-[26rem] rounded-full bg-lavender blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16">
          <p className="chip mb-4">{total} student profiles · free to browse</p>
          <h1 className="max-w-3xl text-3xl leading-tight font-extrabold tracking-tight text-ink sm:text-5xl">
            School students doing <span className="text-gradient">real research</span>.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted sm:text-lg">
            Browse what Buildemics students have researched and built with PhD mentors. Search by skill, subject, grade or project.
          </p>
          <div className="mt-8 max-w-4xl">
            <Suspense>
              <DirectoryFilters facets={facets} />
            </Suspense>
          </div>
          {!filtering && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted">
              <span>Try:</span>
              {["climate research", "machine learning", "brain", "robotics", "health"].map((t) => (
                <Link
                  key={t}
                  href={`/?q=${encodeURIComponent(t)}`}
                  className="rounded-full border border-line bg-white px-3 py-1 hover:border-spark hover:text-spark"
                >
                  {t}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {filtering && (
          <p className="mb-5 text-sm text-muted" aria-live="polite">
            {results.length} {results.length === 1 ? "student" : "students"} found
            {filters.q && mode === "semantic" && " · ranked by meaning (semantic search)"}
            {filters.q && mode === "keyword" && " · matched on topics and related concepts"}
          </p>
        )}

        {results.length === 0 ? (
          <div className="panel p-10 text-center">
            <p className="text-lg font-semibold">No students match that yet.</p>
            <p className="mt-1 text-muted">Try a broader topic, or clear the filters.</p>
            <Link href="/" className="btn-secondary mt-5">
              Clear filters
            </Link>
          </div>
        ) : filtering ? (
          <Grid items={results} />
        ) : (
          <>
            {featured.length > 0 && (
              <section aria-labelledby="featured-h" className="mb-10">
                <h2 id="featured-h" className="text-xl font-bold">
                  Buildemics Researchers
                </h2>
                <p className="mb-4 text-sm text-muted">Students who completed a research programme with a Buildemics PhD mentor.</p>
                <Grid items={featured} />
              </section>
            )}
            {others.length > 0 && (
              <section aria-labelledby="all-h">
                <h2 id="all-h" className="mb-4 text-xl font-bold">
                  More students
                </h2>
                <Grid items={others} />
              </section>
            )}
          </>
        )}

        <div className="brand-gradient mt-14 flex flex-col items-start justify-between gap-4 rounded-3xl p-8 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold">Are you a student? Add your profile in two minutes.</h2>
            <p className="mt-1 text-white/80">Upload your resume, AI drafts your card, you review it and choose what is public.</p>
          </div>
          <Link href="/signup" className="btn shrink-0 bg-white text-spark hover:bg-lavender">
            Create my profile
          </Link>
        </div>
      </div>
    </>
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
