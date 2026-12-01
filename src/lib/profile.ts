import { z } from "zod";
import type { Profile } from "@prisma/client";

const str = (max: number) =>
  z
    .string()
    .catch("")
    .transform((s) => s.replace(/\s+/g, " ").trim().slice(0, max));

const optStr = (max: number) =>
  z
    .string()
    .nullish()
    .catch(null)
    .transform((s) => (s ? s.replace(/\s+/g, " ").trim().slice(0, max) : undefined) || undefined);

const strList = (maxItems: number, maxLen: number) =>
  z
    .array(z.string().catch(""))
    .catch([])
    .transform((arr) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const raw of arr) {
        const s = raw.replace(/\s+/g, " ").trim().slice(0, maxLen);
        const k = s.toLowerCase();
        if (!s || seen.has(k)) continue;
        seen.add(k);
        out.push(s);
      }
      return out.slice(0, maxItems);
    });

const url = z
  .string()
  .nullish()
  .catch(null)
  .transform((s) => normalizeUrl(s ?? "") || undefined);

export function normalizeUrl(raw: string): string {
  let s = raw.trim();
  if (!s) return "";
  if (/^mailto:/i.test(s)) return "";
  if (!/^https?:\/\//i.test(s)) {
    if (!/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(s)) return "";
    s = `https://${s}`;
  }
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}

export const WorkItemSchema = z.object({
  title: str(140),
  summary: str(700),
  role: optStr(80),
  year: optStr(20),
  link: url,
  tags: strList(8, 40),
});
export type WorkItem = z.infer<typeof WorkItemSchema>;

export const LinkSchema = z.object({
  label: str(40),
  url: url,
});
export type LinkItem = { label: string; url: string };

const workList = (max: number) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((arr) =>
      arr
        .map((x) => WorkItemSchema.safeParse(x))
        .filter((r) => r.success && r.data.title)
        .map((r) => r.data as WorkItem)
        .slice(0, max),
    );

/** The editable card content. Also the shape the LLM must return. */
export const CardSchema = z.object({
  name: str(80),
  headline: str(140),
  bio: str(900),
  school: str(120),
  grade: str(40),
  location: str(80),
  contactEmail: z
    .string()
    .catch("")
    .transform((s) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim()) ? s.trim().toLowerCase() : "")),
  skills: strList(20, 40),
  subjects: strList(8, 40),
  awards: strList(8, 140),
  research: workList(6),
  projects: workList(8),
  links: z
    .array(z.unknown())
    .catch([])
    .transform((arr) => {
      const seen = new Set<string>();
      const out: LinkItem[] = [];
      for (const x of arr) {
        const r = LinkSchema.safeParse(x);
        if (!r.success || !r.data.url || seen.has(r.data.url)) continue;
        seen.add(r.data.url);
        out.push({ label: r.data.label || labelForUrl(r.data.url), url: r.data.url });
      }
      return out.slice(0, 8);
    }),
});
export type Card = z.infer<typeof CardSchema>;

export const PrivacySchema = z.object({
  showSchool: z.boolean().catch(true),
  showGrade: z.boolean().catch(true),
  showLocation: z.boolean().catch(true),
  showEmail: z.boolean().catch(false),
  showLinks: z.boolean().catch(true),
});
export type Privacy = z.infer<typeof PrivacySchema>;

export function labelForUrl(u: string): string {
  try {
    const host = new URL(u).hostname.replace(/^www\./, "");
    if (host.includes("github")) return "GitHub";
    if (host.includes("linkedin")) return "LinkedIn";
    if (host.includes("kaggle")) return "Kaggle";
    if (host.includes("scholar.google")) return "Google Scholar";
    if (host.includes("orcid")) return "ORCID";
    if (host.includes("youtube") || host === "youtu.be") return "YouTube";
    if (host.includes("medium")) return "Medium";
    if (host.includes("arxiv")) return "arXiv";
    if (host.includes("devpost")) return "Devpost";
    return host;
  } catch {
    return "Link";
  }
}

export function cardFromProfile(p: Profile): Card {
  return CardSchema.parse({
    name: p.name,
    headline: p.headline,
    bio: p.bio,
    school: p.school,
    grade: p.grade,
    location: p.location,
    contactEmail: p.contactEmail,
    skills: p.skills,
    subjects: p.subjects,
    awards: p.awards,
    research: p.research,
    projects: p.projects,
    links: p.links,
  });
}

/** What the public is allowed to see: privacy toggles applied. */
export type PublicProfile = Card & {
  slug: string;
  featured: boolean;
  programme: string | null;
  updatedAt: Date;
  publishedAt: Date | null;
  /** Seeded demo profile, labelled as a sample so it is never mistaken for a real student. */
  sample?: boolean;
};

export function toPublic(p: Profile): PublicProfile {
  const c = cardFromProfile(p);
  return {
    ...c,
    school: p.showSchool ? c.school : "",
    grade: p.showGrade ? c.grade : "",
    location: p.showLocation ? c.location : "",
    contactEmail: p.showEmail ? c.contactEmail : "",
    links: p.showLinks ? c.links : [],
    slug: p.slug,
    featured: p.featured,
    programme: p.programme,
    updatedAt: p.updatedAt,
    publishedAt: p.publishedAt,
    sample: p.aiSource === "seed",
  };
}

/** The single rule for "is this profile visible to the public?" */
export const PUBLIC_WHERE = { consent: true, published: true, NOT: { name: "" } } as const;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0][0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function slugify(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "student"
  );
}

/** Text used for search + embeddings. */
export function searchText(p: PublicProfile): string {
  return [
    p.name,
    p.headline,
    p.bio,
    p.school,
    p.grade,
    p.location,
    p.skills.join(", "),
    p.subjects.join(", "),
    p.awards.join(". "),
    ...p.research.map((r) => `${r.title}. ${r.summary} ${r.tags.join(" ")}`),
    ...p.projects.map((r) => `${r.title}. ${r.summary} ${r.tags.join(" ")}`),
    p.featured ? "Buildemics Researcher featured research programme" : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Normalise a free-text grade into a sortable/filterable label, e.g. "Grade 11". */
export function gradeLabel(grade: string): string {
  const m = grade.match(/(\d{1,2})/);
  if (m) {
    const n = parseInt(m[1], 10);
    if (n >= 6 && n <= 12) return `Grade ${n}`;
  }
  if (/gap|graduat|alumn|undergrad|college|university/i.test(grade)) return "Graduated";
  return grade.trim();
}
