"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser, destroySession } from "@/lib/auth";
import { extractCard, embed, type ProjectInput } from "@/lib/ai";
import { fetchLinkText, fileToText } from "@/lib/extract";
import { CardSchema, PrivacySchema, searchText, slugify, toPublic, type Card } from "@/lib/profile";

async function requireProfile() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
  if (!profile) throw new Error("Profile missing");
  return { user, profile };
}

function revalidatePublic(slug: string) {
  revalidatePath("/");
  revalidatePath(`/students/${slug}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
}

export async function setConsent(consent: boolean) {
  const { profile } = await requireProfile();
  await prisma.profile.update({
    where: { id: profile.id },
    data: { consent, consentAt: consent ? new Date() : null },
  });
  revalidatePublic(profile.slug);
  revalidatePath("/dashboard");
}

export type GenerateResult =
  | { ok: true; card: Card; engine: string; warnings: string[] }
  | { ok: false; error: string };

export async function generateDraft(formData: FormData): Promise<GenerateResult> {
  await requireProfile();
  try {
    const resume = formData.get("resume");
    let resumeText = "";
    let resumePdf: Uint8Array | undefined;
    if (resume instanceof File && resume.size > 0) {
      const r = await fileToText(resume);
      resumeText = r.text;
      resumePdf = r.bytes;
    }

    const count = Math.min(Number(formData.get("projectCount") ?? 0) || 0, 8);
    const projects: ProjectInput[] = [];
    for (let i = 0; i < count; i++) {
      const title = String(formData.get(`project_${i}_title`) ?? "").trim().slice(0, 140);
      const link = String(formData.get(`project_${i}_link`) ?? "").trim().slice(0, 500);
      const description = String(formData.get(`project_${i}_description`) ?? "").trim().slice(0, 3000);
      const file = formData.get(`project_${i}_file`);
      const fileText = file instanceof File && file.size > 0 ? (await fileToText(file)).text : "";
      if (!title && !link && !description && !fileText) continue;
      projects.push({ title, link, description, fileText, linkText: "" });
    }
    await Promise.all(projects.map(async (p) => (p.linkText = p.link ? await fetchLinkText(p.link) : "")));

    const notes = String(formData.get("notes") ?? "").slice(0, 3000);
    if (!resumeText && !resumePdf && !projects.length && !notes.trim()) {
      return { ok: false, error: "Upload a resume or add at least one project so the AI has something to read." };
    }

    const { card, engine, warnings } = await extractCard({ resumeText, resumePdf, projects, notes });
    if (resumePdf && !resumeText && engine === "rule-based parser") {
      warnings.unshift("Your PDF looks scanned (no text layer). Add an AI key or type key details into the notes box.");
    }
    await prisma.profile.update({ where: { userId: (await getCurrentUser())!.id }, data: { aiSource: engine } });
    // The uploaded files are never stored: only the generated, student-approved card is saved.
    return { ok: true, card, engine, warnings };
  } catch (e) {
    console.error("[generateDraft]", e);
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong while reading your files." };
  }
}

export type SaveResult = { ok: true; slug: string; published: boolean } | { ok: false; error: string };

async function uniqueSlug(base: string, selfId: string) {
  let slug = base;
  for (let i = 2; i < 50; i++) {
    const clash = await prisma.profile.findUnique({ where: { slug } });
    if (!clash || clash.id === selfId) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function saveProfile(input: { card: unknown; privacy: unknown; publish?: boolean }): Promise<SaveResult> {
  const { profile } = await requireProfile();
  const card = CardSchema.parse(input.card);
  const privacy = PrivacySchema.parse(input.privacy);
  if (!card.name) return { ok: false, error: "Add your name before saving." };

  let published = profile.published;
  if (input.publish === true) {
    if (!profile.consent) return { ok: false, error: "Turn on directory consent first. Nothing is public without it." };
    if (!card.headline) return { ok: false, error: "Add a headline before publishing." };
    published = true;
  } else if (input.publish === false) {
    published = false;
  }

  const slug = profile.slug.startsWith("student-") ? await uniqueSlug(slugify(card.name), profile.id) : profile.slug;
  const data = {
    ...card,
    research: card.research as unknown as Prisma.InputJsonValue,
    projects: card.projects as unknown as Prisma.InputJsonValue,
    links: card.links as unknown as Prisma.InputJsonValue,
    ...privacy,
    slug,
    published,
    publishedAt: published ? (profile.publishedAt ?? new Date()) : null,
  };
  const saved = await prisma.profile.update({ where: { id: profile.id }, data });

  // Refresh the semantic-search vector (no-op without an embeddings key)
  const vector = await embed(searchText(toPublic(saved)), "document");
  if (vector) await prisma.profile.update({ where: { id: profile.id }, data: { embedding: vector } });

  revalidatePublic(slug);
  if (slug !== profile.slug) revalidatePublic(profile.slug);
  revalidatePath("/dashboard");
  return { ok: true, slug, published };
}

export async function deleteAccount() {
  const { user } = await requireProfile();
  await prisma.user.delete({ where: { id: user.id } });
  await destroySession();
  revalidatePath("/");
  redirect("/?deleted=1");
}
