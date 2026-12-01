import "server-only";
import { CardSchema, type Card, labelForUrl, normalizeUrl } from "./profile";
import { heuristicCard } from "./heuristic";

export type ProjectInput = {
  title: string;
  link: string;
  description: string;
  fileText: string;
  linkText: string;
};

export type ExtractInput = {
  resumeText: string;
  resumePdf?: Uint8Array; // sent to the model when text extraction fails (scanned PDFs)
  projects: ProjectInput[];
  notes: string;
};

export type ExtractResult = { card: Card; engine: string; warnings: string[] };

const SYSTEM_PROMPT = `You turn a school student's resume and project notes into a structured public profile card for the Buildemics student directory (Buildemics pairs school students with PhD mentors for real research).

Rules:
- Use ONLY facts present in the input. Never invent schools, grades, awards, numbers, links or results. If something is unknown, return an empty string or empty list.
- Resumes may be messy (broken PDF text, odd spacing, mixed ordering, tables flattened into lines). Reconstruct sensibly, fix capitalisation and obvious spacing errors, and merge duplicates.
- name: the student's full name in Title Case.
- headline: one punchy line, max 110 characters, about what they research/build (e.g. "Grade 11 student modelling urban heat islands with satellite data"). No buzzwords like "passionate" or "aspiring".
- bio: 2-3 factual sentences in third person.
- school: school name only. grade: normalise to "Grade N" when a grade/class/standard/year is given (e.g. "Class XI" -> "Grade 11"); if only a graduation year is given use "Class of YYYY".
- location: city, country if stated.
- contactEmail: the student's email if present.
- skills: up to 15 concrete skills (programming languages, tools, lab or research methods, e.g. "Python", "CRISPR basics", "Literature review", "Arduino"). Title Case, no soft-skill filler unless clearly evidenced.
- subjects: up to 6 broad academic fields (e.g. "Climate Science", "Neuroscience", "Computer Science", "Economics").
- research: inquiry work (a research question, method, findings, paper, poster, mentored study). summary = 1-3 sentences: question, method, result. role e.g. "Lead author". year if known. tags = 2-5 topics.
- projects: things they built or ran (apps, robots, websites, clubs, competitions entries). summary = 1-2 sentences on what it does and impact. Include every project the student explicitly added.
- awards: competitions, olympiads, scholarships, publications - short strings.
- links: only URLs that appear in the input (GitHub, LinkedIn, portfolio, papers). label = short site name.
Return JSON only.`;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    headline: { type: "STRING" },
    bio: { type: "STRING" },
    school: { type: "STRING" },
    grade: { type: "STRING" },
    location: { type: "STRING" },
    contactEmail: { type: "STRING" },
    skills: { type: "ARRAY", items: { type: "STRING" } },
    subjects: { type: "ARRAY", items: { type: "STRING" } },
    awards: { type: "ARRAY", items: { type: "STRING" } },
    research: { type: "ARRAY", items: workItemSchema() },
    projects: { type: "ARRAY", items: workItemSchema() },
    links: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { label: { type: "STRING" }, url: { type: "STRING" } },
        required: ["label", "url"],
      },
    },
  },
  required: ["name", "headline", "bio", "school", "grade", "skills", "subjects", "research", "projects", "links"],
};

function workItemSchema() {
  return {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      summary: { type: "STRING" },
      role: { type: "STRING" },
      year: { type: "STRING" },
      link: { type: "STRING" },
      tags: { type: "ARRAY", items: { type: "STRING" } },
    },
    required: ["title", "summary", "tags"],
  };
}

export function buildUserPrompt(input: ExtractInput): string {
  const parts: string[] = [];
  if (input.resumeText.trim()) {
    parts.push(`=== RESUME (text extracted from PDF; may be messy) ===\n${input.resumeText.slice(0, 18000)}`);
  } else if (input.resumePdf) {
    parts.push("=== RESUME ===\n(The resume PDF is attached; its text layer was empty, so read it directly.)");
  }
  input.projects.forEach((p, i) => {
    const lines = [`=== PROJECT ${i + 1} (added by the student) ===`];
    if (p.title) lines.push(`Title: ${p.title}`);
    if (p.link) lines.push(`Link: ${p.link}`);
    if (p.description) lines.push(`Description: ${p.description}`);
    if (p.fileText) lines.push(`Attached file text:\n${p.fileText.slice(0, 6000)}`);
    if (p.linkText) lines.push(`Content fetched from the link:\n${p.linkText.slice(0, 4000)}`);
    parts.push(lines.join("\n"));
  });
  if (input.notes.trim()) parts.push(`=== EXTRA NOTES FROM THE STUDENT ===\n${input.notes.slice(0, 3000)}`);
  return parts.join("\n\n");
}

/** Strip anything the model may have hallucinated: links and emails must appear in the source. */
function groundCard(card: Card, source: string, input: ExtractInput): { card: Card; warnings: string[] } {
  const warnings: string[] = [];
  const hay = source.toLowerCase();
  const known = new Set(input.projects.map((p) => normalizeUrl(p.link)).filter(Boolean));
  const seen = (u?: string) => {
    if (!u) return false;
    if (known.has(u)) return true;
    const bare = u.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
    return hay.includes(bare);
  };
  const links = card.links.filter((l) => {
    const ok = seen(l.url);
    if (!ok) warnings.push(`Removed a link the AI could not find in your files: ${l.url}`);
    return ok;
  });
  const fixItems = (items: Card["projects"]) => items.map((it) => ({ ...it, link: seen(it.link) ? it.link : undefined }));
  const contactEmail = card.contactEmail && hay.includes(card.contactEmail.toLowerCase()) ? card.contactEmail : "";

  // Make sure every project the student typed in appears on the card.
  const projects = fixItems(card.projects);
  for (const p of input.projects) {
    if (!p.title) continue;
    const exists = projects.some((x) => x.title.toLowerCase().includes(p.title.toLowerCase().slice(0, 20)));
    if (!exists && projects.length < 8) {
      projects.push({ title: p.title, summary: p.description.slice(0, 400), link: normalizeUrl(p.link) || undefined, tags: [], role: undefined, year: undefined });
    }
  }
  for (const p of input.projects) {
    const u = normalizeUrl(p.link);
    if (u && !links.some((l) => l.url === u) && !projects.some((x) => x.link === u) && links.length < 8) {
      links.push({ label: labelForUrl(u), url: u });
    }
  }
  return { card: { ...card, links, contactEmail, projects, research: fixItems(card.research) }, warnings };
}

/** Last Gemini model that answered, shown to the student as the engine. */
let lastGeminiModel = "";

async function geminiRequest(model: string, parts: Record<string, unknown>[], key: string, thinking: boolean, timeoutMs: number) {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        // Extraction doesn't need deep reasoning; low thinking keeps drafts to a few seconds.
        ...(thinking ? { thinkingConfig: { thinkingLevel: "low" } } : {}),
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function callGemini(input: ExtractInput, key: string): Promise<unknown> {
  const parts: Record<string, unknown>[] = [{ text: buildUserPrompt(input) }];
  if (!input.resumeText.trim() && input.resumePdf && input.resumePdf.byteLength < 15_000_000) {
    parts.push({ inline_data: { mime_type: "application/pdf", data: Buffer.from(input.resumePdf).toString("base64") } });
  }
  // Primary model, a quick retry for "high demand" errors, then a lighter model as backup.
  const primary = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const backup = process.env.GEMINI_FALLBACK_MODEL || "gemini-flash-lite-latest";
  const attempts: { model: string; waitMs: number }[] = [
    { model: primary, waitMs: 0 },
    { model: primary, waitMs: 1500 },
    { model: backup, waitMs: 0 },
  ];
  let lastError = "";
  let primaryTimedOut = false;
  for (const { model, waitMs } of attempts) {
    // A slow primary won't get faster on retry: go straight to the backup model.
    if (primaryTimedOut && model === primary) continue;
    if (waitMs) await new Promise((r) => setTimeout(r, waitMs));
    try {
      let res = await geminiRequest(model, parts, key, true, model === primary ? 20_000 : 30_000);
      // Some models reject the thinking setting; retry the same model without it.
      if (res.status === 400 && /thinking/i.test(await res.clone().text())) {
        res = await geminiRequest(model, parts, key, false, 25_000);
      }
      if (!res.ok) {
        lastError = `Gemini ${model} ${res.status}: ${(await res.text()).slice(0, 200)}`;
        if ([429, 500, 503, 504].includes(res.status)) continue;
        throw new Error(lastError);
      }
      const data = await res.json();
      const text: string = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
      lastGeminiModel = data?.modelVersion || model;
      return JSON.parse(text);
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      if (!/timeout|aborted/i.test(lastError)) throw e;
      if (model === primary) primaryTimedOut = true;
    }
  }
  throw new Error(lastError || "Gemini unavailable");
}

async function callOpenAICompatible(input: ExtractInput, key: string): Promise<unknown> {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `${SYSTEM_PROMPT}\n\nJSON keys: name, headline, bio, school, grade, location, contactEmail, skills[], subjects[], awards[], research[{title,summary,role,year,link,tags[]}], projects[{title,summary,role,year,link,tags[]}], links[{label,url}].`,
        },
        { role: "user", content: buildUserPrompt(input) },
      ],
    }),
    signal: AbortSignal.timeout(55_000),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return JSON.parse(data?.choices?.[0]?.message?.content ?? "{}");
}

export function aiEngineName(): string {
  if (process.env.GEMINI_API_KEY) return `Gemini (${process.env.GEMINI_MODEL || "gemini-flash-latest"})`;
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_MODEL || "gpt-4o-mini";
  return "rule-based parser";
}

export async function extractCard(input: ExtractInput): Promise<ExtractResult> {
  const source = buildUserPrompt(input);
  const warnings: string[] = [];
  let raw: unknown = null;
  let engine = "rule-based parser";

  try {
    if (process.env.GEMINI_API_KEY) {
      raw = await callGemini(input, process.env.GEMINI_API_KEY);
      engine = `Gemini (${lastGeminiModel})`;
    } else if (process.env.OPENAI_API_KEY) {
      raw = await callOpenAICompatible(input, process.env.OPENAI_API_KEY);
      engine = aiEngineName();
    }
  } catch (e) {
    console.error("[ai] LLM extraction failed, using fallback:", e);
    warnings.push("The AI service was unavailable, so a simpler parser built this draft. Please review it carefully.");
    raw = null;
  }

  if (!raw) {
    const card = heuristicCard(input);
    const grounded = groundCard(card, source, input);
    return { card: grounded.card, engine: "rule-based parser", warnings: [...warnings, ...grounded.warnings] };
  }

  const card = CardSchema.parse(raw);
  const grounded = groundCard(card, source, input);
  return { card: grounded.card, engine, warnings: [...warnings, ...grounded.warnings] };
}

/** Embeddings for semantic search. Returns null when no embedding provider is configured. */
export async function embed(text: string, kind: "document" | "query"): Promise<number[] | null> {
  try {
    if (process.env.GEMINI_API_KEY) {
      const model = process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001";
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          content: { parts: [{ text: text.slice(0, 8000) }] },
          taskType: kind === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT",
          outputDimensionality: 768,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`embed ${res.status}`);
      const data = await res.json();
      return data?.embedding?.values ?? null;
    }
    if (process.env.OPENAI_API_KEY && !process.env.OPENAI_BASE_URL) {
      const res = await fetch("https://api.openai.com/v1/embeddings", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({ model: "text-embedding-3-small", input: text.slice(0, 8000) }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`embed ${res.status}`);
      const data = await res.json();
      return data?.data?.[0]?.embedding ?? null;
    }
  } catch (e) {
    console.error("[ai] embedding failed:", e);
  }
  return null;
}
