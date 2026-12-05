import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Skeleton from "@/components/Skeleton";
import { getCurrentUserId } from "@/lib/current-user";
import { getProperties } from "@/lib/properties";
import { getConditionReports } from "@/lib/condition-reports";

export const metadata: Metadata = {
    title: "Evidence packages",
    description: "Bundle your condition reports and photos into a print-ready package for your landlord.",
};

const plural = (count: number, word: string) => `${count} ${count === 1 ? word : `${word}s`}`;

/** Reads the session and database per request, so it streams in inside <Suspense>. */
async function PackageList() {
    const userId = await getCurrentUserId();
    const properties = await getProperties(userId);

    if (properties.length === 0) {
        return (
            <div className="mt-8 rounded-xl border border-stone-200 bg-white p-8 text-center">
                <p className="text-stone-700">
                    You haven&apos;t added a property yet. Add one, record a condition report, and then come
                    back to build its evidence package.
                </p>
                <Link
                    href="/properties/new"
                    className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                    Add a property
                </Link>
            </div>
        );
    }

    // A handful of properties per renter, so one query each is fine.
    const withReports = await Promise.all(
        properties.map(async (property) => {
            const reports = await getConditionReports(userId, property.id);
            const photos = reports.reduce(
                (sum, r) => sum + r.observations.reduce((n, o) => n + o.photoUrls.length, 0),
                0
            );
            return { property, reports: reports.length, photos };
        })
    );

    return (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {withReports.map(({ property, reports, photos }) => (
                <li key={property.id} className="flex flex-col rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
                    <h2 className="text-xl font-semibold">{property.name}</h2>
                    <p className="mt-1 text-sm text-stone-600">
                        {property.address}, {property.city}
                    </p>
                    <p className="mt-3 text-sm text-stone-800">
                        {plural(reports, "condition report")} · {plural(photos, "photo")}
                    </p>

                    <div className="mt-auto pt-5">
                        {reports > 0 ? (
                            <Link
                                href={`/packages/${property.id}`}
                                className="inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                            >
                                Build package<span className="sr-only"> for {property.name}</span>
                            </Link>
                        ) : (
                            <p className="text-sm text-stone-600">
                                No reports yet.{" "}
                                <Link
                                    href={`/properties/${property.id}/condition/new`}
                                    className="font-semibold text-teal-700 underline-offset-2 hover:underline"
                                >
                                    Record a walkthrough<span className="sr-only"> for {property.name}</span>
                                </Link>
                            </p>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}

function PackageListSkeleton() {
    return (
        <div aria-busy="true" className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <span className="sr-only">Loading your properties…</span>
            {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-44 rounded-xl" />
            ))}
        </div>
    );
}

export default function PackagesPage() {
    return (
        <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <h1 className="text-3xl font-bold md:text-4xl">Evidence packages</h1>
            <p className="mt-2 max-w-2xl text-stone-600">
                Bundle a property&apos;s condition reports and photos into one dated document you can print or
                save as a PDF and send to your landlord when you ask for your deposit back.
            </p>

            <Suspense fallback={<PackageListSkeleton />}>
                <PackageList />
            </Suspense>
        </main>
    );
}
