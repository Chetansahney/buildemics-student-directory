import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { normalizeUrl } from "./profile";

export const MAX_FILE_BYTES = 4 * 1024 * 1024;

/** Extract text from an uploaded file. PDFs via unpdf; plain-text formats read directly. */
export async function fileToText(file: File): Promise<{ text: string; bytes?: Uint8Array }> {
  if (!file || file.size === 0) return { text: "" };
  if (file.size > MAX_FILE_BYTES) throw new Error(`"${file.name}" is larger than 4 MB.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (isPdf) {
    if (String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") throw new Error(`"${file.name}" is not a valid PDF.`);
    try {
      const pdf = await getDocumentProxy(bytes.slice());
      const { text } = await extractText(pdf, { mergePages: true });
      return { text: cleanText(text), bytes };
    } catch {
      return { text: "", bytes };
    }
  }
  if (/\.(txt|md|markdown|csv|json|tex|py|js|ts|ipynb|html?)$/i.test(file.name) || file.type.startsWith("text/")) {
    return { text: cleanText(new TextDecoder().decode(bytes)).slice(0, 20000) };
  }
  return { text: "" };
}

function cleanText(t: string) {
  return t
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function isPrivateHost(host: string) {
  return (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === "[::1]" ||
    host.startsWith("[")
  );
}

/** Best-effort fetch of a project link so the AI has more context (e.g. a GitHub README). */
export async function fetchLinkText(raw: string): Promise<string> {
  const url = normalizeUrl(raw);
  if (!url) return "";
  try {
    const u = new URL(url);
    if (isPrivateHost(u.hostname)) return "";

    // GitHub repo -> README via the public API (much cleaner than the HTML page)
    const gh = u.hostname === "github.com" ? u.pathname.split("/").filter(Boolean) : [];
    if (gh.length >= 2) {
      const res = await fetch(`https://api.github.com/repos/${gh[0]}/${gh[1]}/readme`, {
        headers: { accept: "application/vnd.github.raw", "user-agent": "buildemics-directory" },
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) return (await res.text()).slice(0, 5000);
    }

    const res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; BuildemicsDirectoryBot/1.0)" },
      redirect: "follow",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return "";
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("text/html") && !type.includes("text/plain")) return "";
    const html = (await res.text()).slice(0, 300_000);
    const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "";
    const desc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? "";
    const body = html
      .replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
    return `${title}\n${desc}\n${body}`.slice(0, 4000);
  } catch {
    return "";
  }
}
