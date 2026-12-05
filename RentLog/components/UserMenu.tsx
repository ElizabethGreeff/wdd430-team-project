import Link from "next/link";
import { signOutAction } from "@/lib/auth-actions";
import { getSession } from "@/lib/current-user";

/**
 * Displays "Signed in as …" + Sign out when authenticated, or a Sign in button when signed out.
 * Reads the session per request, so it must render inside <Suspense> inside Navbar.
 */
export default async function UserMenu() {
  const session = await getSession();

  if (!session?.user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-stone-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm">
      <span className="max-w-[140px] sm:max-w-[200px] truncate text-stone-600">
        <span className="hidden md:inline">Signed in as </span>
        <span className="font-semibold text-stone-800">
          {session.user.name ?? session.user.email}
        </span>
      </span>
      <form action={signOutAction}>
        <button
          type="submit"
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-stone-800 hover:bg-stone-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
