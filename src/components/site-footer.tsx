import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>© Buildemics · Profiles appear only with each student&apos;s consent.</p>
        <div className="flex gap-5">
          <Link href="/llms.txt" className="hover:text-ink">llms.txt</Link>
          <Link href="/sitemap.xml" className="hover:text-ink">Sitemap</Link>
          <Link href="/api/students" className="hover:text-ink">JSON</Link>
        </div>
      </div>
    </footer>
  );
}
