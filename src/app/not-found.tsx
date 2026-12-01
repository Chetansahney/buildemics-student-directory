import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="chip">404</p>
      <h1 className="mt-4 text-2xl font-bold">This profile isn&apos;t public</h1>
      <p className="mt-2 text-muted">The student may have turned off directory visibility, or the link is wrong.</p>
      <Link href="/" className="btn-primary mt-6">Browse the directory</Link>
    </div>
  );
}
