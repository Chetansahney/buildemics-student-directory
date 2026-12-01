import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { next } = await searchParams;
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to edit your profile card."
      aside={
        <div className="mt-4 rounded-xl bg-tint/70 px-4 py-3 text-[13px] text-accent-strong">
          <p className="font-medium">Reviewing this project?</p>
          <p className="mt-0.5">Demo student: <code>demo@buildemics.test</code> / <code>demo-student-2026</code></p>
          <p>Admin: <code>admin@buildemics.test</code> / <code>demo-admin-2026</code></p>
        </div>
      }
    >
      <AuthForm mode="login" next={next} />
    </AuthShell>
  );
}
