import "server-only";
import { prisma } from "./db";
import { embed } from "./ai";
import { PUBLIC_WHERE, gradeLabel, searchText, toPublic, type PublicProfile } from "./profile";

export type DirectoryFilters = { q?: string; skill?: string; subject?: string; grade?: string; featured?: boolean };

export async function getPublicProfiles(): Promise<(PublicProfile & { embedding: number[] | null })[]> {
  const rows = await prisma.profile.findMany({
    where: PUBLIC_WHERE,
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
  });
  return rows.map((r) => ({ ...toPublic(r), embedding: Array.isArray(r.embedding) ? (r.embedding as number[]) : null }));
}

export async function getPublicProfile(slug: string) {
  const row = await prisma.profile.findFirst({ where: { slug, ...PUBLIC_WHERE } });
  return row ? toPublic(row) : null;
}

/* ---------------- lexical + concept search ---------------- */

const STOP = new Set(
  "a an and are as at be by did do does doing for from has have in into is it of on or that the their them they this to was who with students student kids people someone anyone interested work works working worked find show me any some like about".split(
    " ",
  ),
);

/** Small hand-built concept graph so "climate research" also finds "carbon emissions" or "urban heat". */
const CONCEPTS: Record<string, string[]> = {
  climate: ["carbon", "emission", "weather", "environment", "sustainability", "renewable", "pollution", "warming", "heat", "temperature", "ecology", "monsoon"],
  environment: ["climate", "ecology", "pollution", "sustainability", "biodiversity", "conservation", "water"],
  ai: ["machine", "learning", "neural", "deep", "artificial", "intelligence", "nlp", "vision", "model", "llm", "classifier"],
  ml: ["machine", "learning", "neural", "model", "classifier", "ai"],
  health: ["medical", "medicine", "disease", "clinical", "cancer", "diabetes", "healthcare", "diagnosis", "patient", "biology"],
  medicine: ["medical", "health", "disease", "clinical", "diagnosis", "drug", "patient"],
  space: ["astronomy", "astrophysics", "satellite", "planet", "rocket", "telescope", "orbit", "exoplanet"],
  brain: ["neuroscience", "cognitive", "psychology", "eeg", "memory", "neural"],
  neuroscience: ["brain", "cognitive", "eeg", "neuron", "psychology"],
  robot: ["robotics", "arduino", "drone", "electronics", "automation", "sensor", "hardware"],
  hardware: ["arduino", "raspberry", "electronics", "circuit", "sensor", "robotics", "iot"],
  economics: ["economy", "market", "finance", "policy", "behavioural", "behavioral", "trade", "inflation"],
  finance: ["economics", "market", "investment", "money", "fintech"],
  biology: ["genetics", "dna", "protein", "crispr", "microbiology", "cell", "bacteria", "gene"],
  chemistry: ["molecule", "reaction", "polymer", "chemical", "catalyst"],
  physics: ["quantum", "optics", "mechanics", "particle", "astrophysics"],
  math: ["mathematics", "statistics", "calculus", "number", "theory", "olympiad", "probability"],
  coding: ["programming", "software", "python", "javascript", "app", "web", "developer"],
  data: ["statistics", "analysis", "visualization", "dataset", "pandas", "analytics"],
  water: ["river", "purification", "ocean", "marine", "groundwater", "lake", "filtration"],
  energy: ["solar", "battery", "renewable", "power", "wind", "electricity"],
  agriculture: ["crop", "farm", "farmer", "soil", "plant", "yield"],
  social: ["survey", "community", "policy", "sociology", "society", "education"],
  psychology: ["behaviour", "behavior", "cognitive", "mental", "brain"],
  mental: ["psychology", "wellbeing", "anxiety", "stress"],
};

function stem(w: string) {
  if (w.length > 5 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("es") && !w.endsWith("ses")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

function tokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9+#.]+/g) ?? [])
    .map((t) => t.replace(/\.+$/, ""))
    .filter((t) => t && !STOP.has(t))
    .map(stem);
}

/** Words that describe *kind* of work rather than topic: they rank, but never qualify a match on their own. */
const GENERIC = new Set(["research", "researcher", "project", "study", "studi", "build", "built", "builder", "school", "grade", "paper"]);

function expand(q: string): Map<string, number> {
  const terms = new Map<string, number>();
  for (const raw of (q.toLowerCase().match(/[a-z0-9+#.]+/g) ?? []).filter((t) => !STOP.has(t))) {
    const t = stem(raw);
    terms.set(t, 1);
    const rel = CONCEPTS[raw] ?? CONCEPTS[t] ?? [];
    for (const r of rel) {
      const s = stem(r);
      if (!terms.has(s)) terms.set(s, 0.45);
    }
  }
  return terms;
}

function weightedDoc(p: PublicProfile): string[] {
  return [
    ...tokens(p.name),
    ...tokens(`${p.headline} ${p.headline}`),
    ...tokens(`${p.skills.join(" ")} ${p.skills.join(" ")}`),
    ...tokens(`${p.subjects.join(" ")} ${p.subjects.join(" ")}`),
    ...tokens(p.research.map((r) => `${r.title} ${r.title} ${r.tags.join(" ")}`).join(" ")),
    ...tokens(p.projects.map((r) => `${r.title} ${r.title} ${r.tags.join(" ")}`).join(" ")),
    ...tokens(searchText(p)),
  ];
}

function lexicalScores(q: string, docs: PublicProfile[]): number[] {
  const terms = expand(q);
  if (!terms.size) return docs.map(() => 0);
  const onlyGeneric = [...terms.keys()].every((t) => GENERIC.has(t));
  const tokenized = docs.map(weightedDoc);
  const N = docs.length;
  const avgLen = tokenized.reduce((s, d) => s + d.length, 0) / Math.max(N, 1);
  const df = new Map<string, number>();
  for (const d of tokenized) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
  return tokenized.map((d) => {
    const tf = new Map<string, number>();
    for (const t of d) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    let topical = false;
    for (const [t, w] of terms) {
      const f = tf.get(t) ?? 0;
      if (!f) continue;
      if (!GENERIC.has(t)) topical = true;
      const idf = Math.log(1 + (N - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
      score += (GENERIC.has(t) ? 0.3 : 1) * w * idf * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (d.length / avgLen))));
    }
    return topical || onlyGeneric ? score : 0;
  });
}

function cosine(a: number[], b: number[]) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

const queryCache = new Map<string, number[] | null>();

export async function searchDirectory(f: DirectoryFilters) {
  const all = await getPublicProfiles();

  const facets = {
    skills: topValues(all.flatMap((p) => p.skills), 24),
    subjects: topValues(all.flatMap((p) => p.subjects), 16),
    grades: Array.from(new Set(all.map((p) => gradeLabel(p.grade)).filter(Boolean))).sort((a, b) => {
      const na = parseInt(a.replace(/\D/g, "") || "99", 10);
      const nb = parseInt(b.replace(/\D/g, "") || "99", 10);
      return na - nb;
    }),
  };

  let list = all.filter(
    (p) =>
      (!f.skill || p.skills.some((s) => s.toLowerCase() === f.skill!.toLowerCase())) &&
      (!f.subject || p.subjects.some((s) => s.toLowerCase() === f.subject!.toLowerCase())) &&
      (!f.grade || gradeLabel(p.grade) === f.grade) &&
      (!f.featured || p.featured),
  );

  let mode: "none" | "keyword" | "semantic" = "none";
  const q = f.q?.trim().slice(0, 200);
  if (q) {
    const lex = lexicalScores(q, list);
    const maxLex = Math.max(...lex, 0.0001);
    let qv: number[] | null | undefined = queryCache.get(q.toLowerCase());
    if (qv === undefined && list.some((p) => p.embedding)) {
      qv = await embed(q, "query");
      if (queryCache.size > 500) queryCache.clear();
      queryCache.set(q.toLowerCase(), qv);
    }
    const sims = list.map((p) => (qv && p.embedding ? cosine(qv, p.embedding) : 0));
    mode = qv ? "semantic" : "keyword";
    // Embedding similarities sit in a narrow band (~0.5–0.7), so a fixed cutoff can't separate
    // matches from noise. A profile is a semantic hit only if it is close to the best match.
    const floor = Number(process.env.SEMANTIC_THRESHOLD || 0.55);
    const best = Math.max(...sims, 0);
    const cutoff = Math.max(floor, best - Number(process.env.SEMANTIC_MARGIN || 0.03));
    const scored = list
      .map((p, i) => {
        const l = lex[i] / maxLex;
        const s = sims[i];
        const semantic = qv && best > floor ? Math.max(0, (s - floor) / (best - floor)) : 0;
        return { p, score: qv ? 0.6 * semantic + 0.4 * l : l, hit: lex[i] > 0 || (qv ? s >= cutoff : false) };
      })
      .filter((x) => x.hit)
      // Featured researchers still float up when relevance is close
      .sort((a, b) => b.score + (b.p.featured ? 0.08 : 0) - (a.score + (a.p.featured ? 0.08 : 0)));
    list = scored.map((x) => x.p);
  }

  return { results: list.map(({ embedding: _e, ...p }) => p), facets, total: all.length, mode };
}

function topValues(values: string[], n: number): string[] {
  const counts = new Map<string, { label: string; n: number }>();
  for (const v of values) {
    const k = v.toLowerCase();
    const c = counts.get(k) ?? { label: v, n: 0 };
    c.n++;
    counts.set(k, c);
  }
  return [...counts.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, n).map((c) => c.label);
}
