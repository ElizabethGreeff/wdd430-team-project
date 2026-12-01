import Link from "next/link";
import NavLinks from "./NavLinks";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-0 sm:h-16 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-stone-900 hover:text-stone-700 transition-colors"
        >
          RentLog
        </Link>

        <nav aria-label="Main Navigation">
          <NavLinks />
        </nav>
      </div>
    </header>
  );
}
