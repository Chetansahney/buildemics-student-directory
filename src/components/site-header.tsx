import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Logo } from "./logo";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-chalk/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-0.5 whitespace-nowrap">
          <Link href="/" className="btn-ghost hidden sm:inline-flex">Directory</Link>
          {user?.isAdmin && <Link href="/admin" className="btn-ghost hidden sm:inline-flex">Admin</Link>}
          {user ? (
            <>
              <form action={logout}>
                <button className="btn-ghost" type="submit">Log out</button>
              </form>
              <Link href="/dashboard" className="btn-primary ml-1">My profile</Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">Log in</Link>
              <Link href="/signup" className="btn-primary ml-1">Join</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
