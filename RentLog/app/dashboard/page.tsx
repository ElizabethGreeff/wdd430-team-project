import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StatCard from "@/components/StatCard";
import Skeleton from "@/components/Skeleton";
import UserMenu from "@/components/UserMenu";
import { getCurrentUserId } from "@/lib/current-user";
import { getDashboardData } from "@/lib/dashboard";

export const metadata: Metadata = {
    title: "Dashboard",
    description: "Your RentLog account at a glance: properties, condition reports and photos.",
};

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
    });
}

/** plural(2, "photo") → "2 photos"; pass the plural form for irregular words. */
const plural = (count: number, word: string, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;

const primaryButton =
    "rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";
const secondaryButton =
    "rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";

/** Reads the session and the database per request, so it streams in inside <Suspense>. */
async function DashboardContent() {
    const userId = await getCurrentUserId();
    const data = await getDashboardData(userId);
    if (!data) notFound();

    const firstName = data.name.split(" ")[0];

    return (
        <>
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold md:text-4xl">Welcome back, {firstName}</h1>
                    <p className="mt-2 text-stone-600">Here&apos;s everything in your RentLog account.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Link href="/properties/new" className={primaryButton}>
                        Add a property
                    </Link>
                    <Link href="/properties" className={secondaryButton}>
                        All properties
                    </Link>
                </div>
            </header>

            <section aria-labelledby="totals-heading" className="mt-8">
                <h2 id="totals-heading" className="sr-only">
                    Totals
                </h2>
                <dl className="grid gap-4 sm:grid-cols-3">
                    <StatCard label="Properties" value={data.totals.properties} />
                    <StatCard
                        label="Condition reports"
                        value={data.totals.reports}
                        detail={
                            data.totals.properties > 0
                                ? `across ${plural(data.totals.properties, "property", "properties")}`
                                : undefined
                        }
                    />
                    <StatCard label="Photos stored" value={data.totals.photos} detail="Private to your account" />
                </dl>
            </section>

            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
                <section
                    aria-labelledby="properties-heading"
                    className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm"
                >
                    <h2 id="properties-heading" className="text-xl font-semibold">
                        Your properties
                    </h2>
                    {data.properties.length === 0 ? (
                        <div className="mt-4 rounded-lg border border-dashed border-stone-300 p-6 text-center">
                            <p className="text-stone-600">No properties yet. Add your rental to start a move-in report.</p>
                            <Link href="/properties/new" className={`mt-4 inline-block ${primaryButton}`}>
                                Add your first property
                            </Link>
                        </div>
                    ) : (
                        <ul className="mt-4 divide-y divide-stone-200">
                            {data.properties.map((property) => (
                                <li key={property.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                    <div>
                                        <p className="font-semibold text-stone-800">{property.name}</p>
                                        <p className="text-sm text-stone-600">
                                            {property.city} · {plural(property.reportCount, "report")}
                                            {property.lastReportDate && (
                                                <>
                                                    {" "}
                                                    · last on{" "}
                                                    <time dateTime={property.lastReportDate}>
                                                        {formatDate(property.lastReportDate)}
                                                    </time>
                                                </>
                                            )}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Link href={`/properties/${property.id}/condition`} className={secondaryButton}>
                                            Condition reports<span className="sr-only"> for {property.name}</span>
                                        </Link>
                                        <Link href={`/properties/${property.id}/condition/new`} className={secondaryButton}>
                                            New report<span className="sr-only"> for {property.name}</span>
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="space-y-6">
                    <section
                        aria-labelledby="recent-heading"
                        className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm"
                    >
                        <h2 id="recent-heading" className="text-xl font-semibold">
                            Recent reports
                        </h2>
                        {data.recentReports.length === 0 ? (
                            <p className="mt-4 text-sm text-stone-600">
                                No condition reports yet. Start one from a property when you move in.
                            </p>
                        ) : (
                            <ul className="mt-4 space-y-3">
                                {data.recentReports.map((report) => (
                                    <li key={report.id}>
                                        <Link
                                            href={`/properties/${report.propertyId}/condition`}
                                            className="block rounded-lg border border-stone-200 p-3 hover:border-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                                        >
                                            <span className="block font-semibold text-stone-800">
                                                {report.type === "move-in" ? "Move-in" : "Move-out"} · {report.propertyName}
                                            </span>
                                            <span className="block text-sm text-stone-600">
                                                <time dateTime={report.reportDate}>{formatDate(report.reportDate)}</time> ·{" "}
                                                {plural(report.roomCount, "room")} · {plural(report.photoCount, "photo")}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section
                        aria-labelledby="account-heading"
                        className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm"
                    >
                        <h2 id="account-heading" className="text-xl font-semibold">
                            Account
                        </h2>
                        <dl className="mt-4 space-y-2 text-sm">
                            <div>
                                <dt className="font-semibold text-stone-800">Name</dt>
                                <dd className="text-stone-600">{data.name}</dd>
                            </div>
                            <div>
                                <dt className="font-semibold text-stone-800">Email</dt>
                                <dd className="break-all text-stone-600">{data.email}</dd>
                            </div>
                            {data.memberSince && (
                                <div>
                                    <dt className="font-semibold text-stone-800">Member since</dt>
                                    <dd className="text-stone-600">
                                        <time dateTime={data.memberSince}>{formatDate(data.memberSince)}</time>
                                    </dd>
                                </div>
                            )}
                        </dl>
                        <Link href="/profile" className={`mt-4 inline-block ${secondaryButton}`}>
                            Profile settings
                        </Link>
                    </section>
                </div>
            </div>
        </>
    );
}

function DashboardSkeleton() {
    return (
        <div role="status" aria-label="Loading your dashboard">
            <Skeleton className="h-10 w-72" />
            <Skeleton className="mt-3 h-5 w-96 max-w-full" />
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-24" />
                ))}
            </div>
            <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr]">
                <Skeleton className="h-64" />
                <Skeleton className="h-64" />
            </div>
            <span className="sr-only">Loading…</span>
        </div>
    );
}

export default function DashboardPage() {
    return (
        <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <div className="mb-6">
                <Suspense fallback={null}>
                    <UserMenu />
                </Suspense>
            </div>
            <Suspense fallback={<DashboardSkeleton />}>
                <DashboardContent />
            </Suspense>
        </main>
    );
}
