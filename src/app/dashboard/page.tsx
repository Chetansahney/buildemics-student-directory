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
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="mb-8">
        <p className="text-[13px] text-muted">Signed in as {user.email}</p>
        <h1 className="mt-1 text-[28px] font-semibold sm:text-[34px]">{welcome ? "Welcome! Let's build your card." : "My profile"}</h1>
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
