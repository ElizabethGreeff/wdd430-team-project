import { Suspense } from "react";
import UserMenu from "@/components/UserMenu";

// Evidence packages are private (see auth.config.ts); the account bar is left off the printout.
export default function PackagesLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <aside aria-label="Account" className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 print:hidden">
                <Suspense fallback={null}>
                    <UserMenu />
                </Suspense>
            </aside>
            {children}
        </>
    );
}
