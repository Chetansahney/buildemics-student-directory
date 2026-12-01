"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { embed } from "@/lib/ai";
import { searchText, toPublic } from "@/lib/profile";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user?.isAdmin) throw new Error("Admins only");
}

export async function setFeatured(profileId: string, featured: boolean, programme: string) {
  await requireAdmin();
  const p = await prisma.profile.update({
    where: { id: profileId },
    data: { featured, programme: featured ? programme.trim().slice(0, 120) || "Buildemics Research Programme" : null },
  });
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath(`/students/${p.slug}`);
}

export async function reindexAll(): Promise<{ updated: number; error?: string }> {
  await requireAdmin();
  const rows = await prisma.profile.findMany({ where: { NOT: { name: "" } } });
  let updated = 0;
  for (const r of rows) {
    const v = await embed(searchText(toPublic(r)), "document");
    if (!v) return { updated, error: "No embedding provider configured (set GEMINI_API_KEY)." };
    await prisma.profile.update({ where: { id: r.id }, data: { embedding: v } });
    updated++;
  }
  return { updated };
}
