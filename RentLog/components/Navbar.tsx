import { Suspense } from "react";
import Link from "next/link";
import NavLinks from "./NavLinks";
import UserMenu from "./UserMenu";

function NavLinksFallback() {
  return (
    <ul className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs sm:text-sm font-medium text-stone-600">
      <li>
        <Link href="/properties" className="hover:text-stone-900">
          Properties
        </Link>
      </li>
      <li>
        <Link href="/expenses" className="hover:text-stone-900">
          Expenses
        </Link>
      </li>
      <li>
        <Link href="/packages" className="hover:text-stone-900">
          Evidence Package
        </Link>
      </li>
    </ul>
  );
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 md:py-0 md:min-h-16 flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5">
        <Link
          href="/"
          className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-stone-900 hover:text-stone-700 transition-colors"
        >
          RentLog
        </Link>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-6 gap-y-2 w-full sm:w-auto">
          <nav aria-label="Main Navigation">
            <Suspense fallback={<NavLinksFallback />}>
              <NavLinks />
            </Suspense>
          </nav>

          <div className="border-l border-stone-200 pl-3 sm:pl-5">
            <Suspense
              fallback={
                <div className="h-8 w-16 rounded-lg bg-stone-100 animate-pulse" />
              }
            >
              <UserMenu />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}
