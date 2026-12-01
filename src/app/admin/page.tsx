import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { FeatureRow, ReindexButton } from "@/components/admin-controls";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.isAdmin) notFound();
  const rows = await prisma.profile.findMany({
    include: { user: { select: { email: true } } },
    orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
  });

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold">Buildemics Researchers</h1>
          <p className="mt-1 text-[14px] text-muted">Mark students who completed a research programme. They get the badge and are listed first.</p>
        </div>
        <ReindexButton />
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line/70 text-[12px] font-medium tracking-[0.06em] text-subtle uppercase">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Visibility</th>
              <th className="px-4 py-3">Buildemics Researcher</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const live = r.consent && r.published && !!r.name;
              return (
                <tr key={r.id} className="border-b border-line/70 last:border-0">
                  <td className="px-4 py-3 align-top">
                    <p className="font-medium">{r.name || <span className="text-muted italic">No card yet</span>}</p>
                    <p className="text-xs text-muted">{r.user.email}</p>
                  </td>
                  <td className="px-4 py-3 align-top">
                    {live ? (
                      <Link href={`/students/${r.slug}`} className="font-medium text-emerald-700 hover:underline">● Live</Link>
                    ) : (
                      <span className="text-muted">{!r.consent ? "No consent" : !r.published ? "Draft" : "Hidden"}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <FeatureRow id={r.id} featured={r.featured} programme={r.programme ?? ""} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
