import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Logo } from "./logo";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1 text-sm whitespace-nowrap">
          <Link href="/" className="btn-ghost hidden sm:inline-flex">Directory</Link>
          {user?.isAdmin && <Link href="/admin" className="btn-ghost hidden sm:inline-flex">Admin</Link>}
          {user ? (
            <>
              <Link href="/dashboard" className="btn-primary px-4">My profile</Link>
              <form action={logout}>
                <button className="btn-ghost px-3" type="submit">Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost px-3">Log in</Link>
              <Link href="/signup" className="btn-primary px-4">Create profile</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
