import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>Buildemics pairs school students with PhD mentors for real research. Profiles appear here only with the student&apos;s consent.</p>
        <div className="flex gap-4">
          <Link href="/llms.txt" className="hover:text-spark">llms.txt</Link>
          <Link href="/sitemap.xml" className="hover:text-spark">Sitemap</Link>
          <Link href="/api/students" className="hover:text-spark">JSON</Link>
        </div>
      </div>
    </footer>
  );
}
