import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { aiEngineName } from "@/lib/ai";
import { cardFromProfile } from "@/lib/profile";
import { ProfileBuilder } from "@/components/dashboard/profile-builder";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
  if (!profile) redirect("/login");
  const { welcome } = await searchParams;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <p className="text-sm text-muted">Signed in as {user.email}</p>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{welcome ? "Welcome! Let's build your card." : "My profile"}</h1>
      </div>
      <ProfileBuilder
        initial={{
          card: cardFromProfile(profile),
          privacy: {
            showSchool: profile.showSchool,
            showGrade: profile.showGrade,
            showLocation: profile.showLocation,
            showEmail: profile.showEmail,
            showLinks: profile.showLinks,
          },
          consent: profile.consent,
          published: profile.published,
          slug: profile.slug,
          featured: profile.featured,
          programme: profile.programme,
        }}
        aiEngine={aiEngineName()}
      />
    </div>
  );
}
