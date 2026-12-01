import { CardSchema, type Card, labelForUrl, normalizeUrl, type WorkItem } from "./profile";
import type { ExtractInput } from "./ai";

/**
 * Rule-based resume parser used when no LLM key is configured or the LLM call fails.
 * It is deliberately conservative: it only fills fields it can find with high confidence.
 */

const SKILLS = [
  "Python", "Java", "JavaScript", "TypeScript", "C++", "C", "R", "MATLAB", "SQL", "HTML", "CSS", "React", "Node.js",
  "Next.js", "Flutter", "Swift", "Kotlin", "Git", "Linux", "Arduino", "Raspberry Pi", "TensorFlow", "PyTorch",
  "Scikit-learn", "Pandas", "NumPy", "Machine Learning", "Deep Learning", "Computer Vision", "NLP", "Data Analysis",
  "Data Visualization", "Statistics", "Excel", "Tableau", "Figma", "Blender", "Unity", "AutoCAD", "Fusion 360",
  "CAD", "3D Printing", "Robotics", "Electronics", "IoT", "GIS", "QGIS", "Remote Sensing", "Bioinformatics",
  "PCR", "Gel Electrophoresis", "CRISPR", "Microscopy", "Titration", "Spectroscopy", "Literature Review",
  "Research Writing", "Scientific Writing", "Public Speaking", "Debate", "LaTeX", "Econometrics", "Survey Design",
  "Game Development", "Web Development", "App Development", "Cybersecurity", "Blockchain", "Quantum Computing",
];

const SUBJECTS: [string, RegExp][] = [
  ["Computer Science", /computer|software|coding|programming|algorithm|machine learning|\bai\b|artificial intelligence/i],
  ["Biology", /biolog|genetic|cell|dna|protein|microb|ecolog/i],
  ["Chemistry", /chemi|molecul|reaction|titration|polymer/i],
  ["Physics", /physic|quantum|optics|mechanics|astro/i],
  ["Mathematics", /mathemat|calculus|number theory|olympiad|combinator/i],
  ["Environmental Science", /climate|carbon|emission|sustainab|renewable|weather|environment|pollution|air quality|pm2\.5/i],
  ["Neuroscience", /neuro|brain|cognit/i],
  ["Economics", /econom|finance|market|policy/i],
  ["Psychology", /psycholog|behaviou?r|mental health/i],
  ["Medicine", /medic|clinical|disease|health|cancer|diabet|asthma/i],
  ["Engineering", /engineer|robot|electronic|mechanical|circuit|drone/i],
];

const SECTION = /^(education|projects?|research|experience|work experience|internships?|skills?|technical skills|awards?|achievements?|honou?rs|activities|extracurriculars?|publications?|certifications?|languages|interests|contact|summary|objective|about me)\s*:?\s*$/i;

function lines(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/[•●▪■◦·]/g, "").replace(/^\s*[-*–]\s+/, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function sections(ls: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = { _head: [] };
  let cur = "_head";
  for (const l of ls) {
    const m = l.match(SECTION);
    if (m) {
      cur = m[1].toLowerCase().replace(/s$/, "").split(" ").pop()!;
      out[cur] ??= [];
      continue;
    }
    (out[cur] ??= []).push(l);
  }
  return out;
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

function workItems(ls: string[] | undefined): WorkItem[] {
  if (!ls?.length) return [];
  const items: WorkItem[] = [];
  let cur: WorkItem | null = null;
  for (const l of ls) {
    // "Title - description" or "Title : description" on one line
    const inline = l.match(/^(.{3,70}?)\s+(?:-|–|:)\s+(.{20,})$/);
    if (inline && (!cur || cur.summary)) {
      if (cur) items.push(cur);
      const year = l.match(/(20\d{2})/)?.[1];
      cur = { title: inline[1].replace(/\(?20\d{2}\)?/g, "").trim(), summary: inline[2], tags: [], year, link: undefined, role: undefined };
      continue;
    }
    if (inline && cur && !cur.summary) {
      items.push(cur);
      cur = { title: inline[1].trim(), summary: inline[2], tags: [], link: undefined, role: undefined, year: undefined };
      continue;
    }
    const looksLikeTitle = l.length < 90 && !/[.]$/.test(l) && (/^[A-Z0-9]/.test(l) || l.includes(" - ") || l.includes(" | "));
    if (looksLikeTitle && (!cur || cur.summary)) {
      if (cur) items.push(cur);
      const year = l.match(/\b(20\d{2})\b/)?.[1];
      cur = { title: l.replace(/\(?\b20\d{2}\b\)?/g, "").replace(/[-|,\s]+$/, "").trim(), summary: "", tags: [], year, link: undefined, role: undefined };
    } else if (cur) {
      cur.summary = `${cur.summary} ${l}`.trim().slice(0, 600);
    } else {
      cur = { title: l.slice(0, 80), summary: "", tags: [], link: undefined, role: undefined, year: undefined };
    }
  }
  if (cur) items.push(cur);
  return items.slice(0, 6);
}

export function heuristicCard(input: ExtractInput): Card {
  const all = [input.resumeText, input.notes, ...input.projects.map((p) => `${p.title}\n${p.description}\n${p.fileText}`)].join("\n");
  const ls = lines(input.resumeText);
  const sec = sections(ls);

  const email = all.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? "";
  const urls = Array.from(new Set((all.match(/\b(?:https?:\/\/|www\.)[^\s)>\]]+|\b(?:github|linkedin)\.com\/[^\s)>\]]+/gi) ?? []).map((u) => normalizeUrl(u.replace(/[.,;]$/, ""))).filter(Boolean)));

  const nameLine = sec._head.find((l) => /^[A-Za-z][A-Za-z.'-]+(\s+[A-Za-z][A-Za-z.'-]+){1,3}$/.test(l) && !/resume|curriculum|vitae/i.test(l)) ?? "";
  const SCHOOL_RE = /(school|academy|vidyalaya|vidyalayam|high|college|institute|international|public)/i;
  const schoolLine =
    ls
      .find((l) => SCHOOL_RE.test(l) && l.length < 160)
      ?.split(/\s+[-–—|·]+\s+|\s{3,}|\s*\|\s*/)
      .map((x) => x.trim())
      .find((x) => SCHOOL_RE.test(x))
      ?.replace(/(19|20)\d{2}.*$/, "")
      .replace(/[\s,–-]+$/, "") ?? "";
  const gradeMatch = all.match(/\b(?:grade|class|std\.?|standard|year)\s*(xii|xi|x|ix|viii|\d{1,2})\b/i);
  const roman: Record<string, string> = { xii: "12", xi: "11", x: "10", ix: "9", viii: "8" };
  const grade = gradeMatch ? `Grade ${roman[gradeMatch[1].toLowerCase()] ?? gradeMatch[1]}` : (all.match(/class of (20\d{2})/i)?.[0] ?? "");

  const lower = all.toLowerCase();
  const skills = SKILLS.filter((s) => {
    const esc = s.toLowerCase().replace(/[.+*?^$()[\]{}|\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`).test(lower);
  });
  const subjects = SUBJECTS.map(([s, re]) => [s, (all.match(new RegExp(re.source, "gi")) ?? []).length] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([s]) => s)
    .slice(0, 5);

  const research = workItems(sec.research ?? sec.publication);
  const projects = workItems(sec.project);
  for (const p of input.projects) {
    if (p.title || p.description) {
      projects.push({ title: p.title || p.description.slice(0, 60), summary: p.description.slice(0, 500), link: normalizeUrl(p.link) || undefined, tags: [], role: undefined, year: undefined });
    }
  }
  const awards = (sec.award ?? sec.achievement ?? sec.honor ?? sec.honour ?? []).slice(0, 6);

  const name = titleCase(nameLine);
  const topic = subjects[0] ?? (skills[0] ? `${skills[0]}` : "research");
  const headline = [grade, "student", research.length ? `researching ${topic.toLowerCase()}` : `building in ${topic.toLowerCase()}`]
    .filter(Boolean)
    .join(" ");

  return CardSchema.parse({
    name,
    headline: headline.charAt(0).toUpperCase() + headline.slice(1),
    bio: (sec.summary ?? sec.objective ?? sec.me ?? []).join(" ").slice(0, 600),
    school: schoolLine.replace(/\b(20\d{2})\s*[-–]\s*(20\d{2}|present)\b/gi, "").trim(),
    grade,
    location: "",
    contactEmail: email,
    skills,
    subjects,
    awards,
    research,
    projects,
    links: urls.map((u) => ({ label: labelForUrl(u), url: u })),
  });
}
