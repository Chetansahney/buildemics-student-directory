import type { PublicProfile } from "./profile";
import { siteUrl } from "./site";

export function profileUrl(slug: string) {
  return `${siteUrl()}/students/${slug}`;
}

export function profileDescription(p: PublicProfile) {
  const bits = [p.headline, p.school && `${p.school}${p.grade ? `, ${p.grade}` : ""}`, p.skills.length && `Skills: ${p.skills.slice(0, 6).join(", ")}`];
  return bits.filter(Boolean).join(". ").slice(0, 300);
}

/** schema.org graph: ProfilePage -> Person, plus research/projects as CreativeWorks authored by the Person. */
export function profileJsonLd(p: PublicProfile) {
  const url = profileUrl(p.slug);
  const personId = `${url}#person`;
  const works = [
    ...p.research.map((r, i) => ({
      "@type": "ScholarlyArticle",
      "@id": `${url}#research-${i + 1}`,
      name: r.title,
      abstract: r.summary,
      ...(r.year ? { datePublished: r.year } : {}),
      ...(r.link ? { url: r.link } : {}),
      keywords: r.tags.join(", ") || undefined,
      author: { "@id": personId },
    })),
    ...p.projects.map((r, i) => ({
      "@type": "CreativeWork",
      "@id": `${url}#project-${i + 1}`,
      name: r.title,
      description: r.summary,
      ...(r.year ? { dateCreated: r.year } : {}),
      ...(r.link ? { url: r.link } : {}),
      keywords: r.tags.join(", ") || undefined,
      creator: { "@id": personId },
    })),
  ];
  const person = {
    "@type": "Person",
    "@id": personId,
    name: p.name,
    url,
    description: p.bio || p.headline,
    jobTitle: p.grade ? `${p.grade} student` : "Student",
    knowsAbout: [...p.subjects, ...p.skills],
    ...(p.school ? { affiliation: { "@type": "EducationalOrganization", name: p.school } } : {}),
    ...(p.location ? { homeLocation: { "@type": "Place", name: p.location } } : {}),
    ...(p.contactEmail ? { email: `mailto:${p.contactEmail}` } : {}),
    ...(p.links.length ? { sameAs: p.links.map((l) => l.url) } : {}),
    ...(p.awards.length || p.featured
      ? { award: [...(p.featured ? [`Buildemics Researcher${p.programme ? ` (${p.programme})` : ""}`] : []), ...p.awards] }
      : {}),
    memberOf: {
      "@type": "Organization",
      name: p.featured ? "Buildemics Researchers" : "Buildemics Student Directory",
      url: "https://buildemics.com",
    },
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": url,
        url,
        name: `${p.name} – Buildemics student profile`,
        dateModified: p.updatedAt.toISOString(),
        ...(p.publishedAt ? { dateCreated: p.publishedAt.toISOString() } : {}),
        mainEntity: { "@id": personId },
        isPartOf: { "@type": "WebSite", name: "Buildemics Student Directory", url: siteUrl() },
      },
      person,
      ...works,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Student Directory", item: siteUrl() },
          { "@type": "ListItem", position: 2, name: p.name, item: url },
        ],
      },
    ],
  };
}

/** Plain markdown twin of a profile – easiest possible format for LLMs to read and quote. */
export function profileMarkdown(p: PublicProfile): string {
  const out: string[] = [];
  out.push(`# ${p.name}`);
  out.push("");
  out.push(`> ${p.headline}`);
  out.push("");
  const facts = [
    p.featured && `- **Buildemics Researcher:** yes${p.programme ? ` (${p.programme})` : ""}`,
    p.school && `- **School:** ${p.school}`,
    p.grade && `- **Grade:** ${p.grade}`,
    p.location && `- **Location:** ${p.location}`,
    p.subjects.length && `- **Subjects:** ${p.subjects.join(", ")}`,
    p.skills.length && `- **Skills:** ${p.skills.join(", ")}`,
    `- **Profile URL:** ${profileUrl(p.slug)}`,
    `- **Last updated:** ${p.updatedAt.toISOString().slice(0, 10)}`,
  ].filter(Boolean);
  out.push(...(facts as string[]));
  if (p.bio) out.push("", "## About", "", p.bio);
  if (p.research.length) {
    out.push("", "## Research");
    for (const r of p.research) {
      out.push("", `### ${r.title}${r.year ? ` (${r.year})` : ""}`, "", r.summary);
      if (r.role) out.push(`- Role: ${r.role}`);
      if (r.tags.length) out.push(`- Topics: ${r.tags.join(", ")}`);
      if (r.link) out.push(`- Link: ${r.link}`);
    }
  }
  if (p.projects.length) {
    out.push("", "## Projects");
    for (const r of p.projects) {
      out.push("", `### ${r.title}${r.year ? ` (${r.year})` : ""}`, "", r.summary);
      if (r.tags.length) out.push(`- Topics: ${r.tags.join(", ")}`);
      if (r.link) out.push(`- Link: ${r.link}`);
    }
  }
  if (p.awards.length) out.push("", "## Awards", "", ...p.awards.map((a) => `- ${a}`));
  if (p.links.length) out.push("", "## Links", "", ...p.links.map((l) => `- [${l.label}](${l.url})`));
  if (p.sample) out.push("", "_Note: this is a sample profile created to demonstrate the directory; the student is fictional._");
  out.push("", "---", `Source: Buildemics Student Directory. Published with the student's consent. Cite as: ${p.name}, ${profileUrl(p.slug)}`);
  return out.join("\n");
}
