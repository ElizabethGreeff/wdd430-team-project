import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ConditionBadge from "@/components/ConditionBadge";
import PackageReportSection from "@/components/PackageReportSection";
import PrintButton from "@/components/PrintButton";
import Skeleton from "@/components/Skeleton";
import { getSession } from "@/lib/current-user";
import { getEvidencePackage } from "@/lib/evidence-package";

export const metadata: Metadata = {
    title: "Evidence package",
    description: "A print-ready record of a rental's condition reports and photos.",
};

type Params = Promise<{ propertyId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function formatDate(iso: string, month: "long" | "short" = "long"): string {
    return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month, day: "numeric", timeZone: "UTC" });
}

function formatRent(cents: number, currency: string): string {
    return (cents / 100).toLocaleString("en-US", { style: "currency", currency });
}

const asList = (value: string | string[] | undefined) => (value === undefined ? [] : [value].flat());

async function PackageContent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
    const session = await getSession();
    const userId = session?.user?.id;
    if (!userId) redirect("/login");

    const { propertyId } = await params;
    // MongoDB ids are exactly 24 hex characters; anything else can't be a property.
    if (!/^[a-f0-9]{24}$/i.test(propertyId)) notFound();

    // The builder form sends ?chosen=1&r=<id>&r=<id>&photos=on. With no form yet, include everything.
    const query = await searchParams;
    const submitted = query.chosen === "1";
    const selectedIds = submitted ? asList(query.r) : undefined;
    const includePhotos = !submitted || query.photos === "on";

    const pkg = await getEvidencePackage(userId, propertyId, selectedIds);
    // Same 404 whether the property doesn't exist or belongs to someone else.
    if (!pkg) notFound();

    const { property, allReports, reports, comparison } = pkg;
    const renter = session.user?.name ?? session.user?.email ?? "The tenant";
    const generated = new Date().toISOString();
    const location = [property.address, property.city, property.region, property.postalCode].filter(Boolean).join(", ");
    const worseRooms = comparison?.rooms.filter((r) => r.worse) ?? [];

    return (
        <>
            <h1 className="mb-6 text-3xl font-bold md:text-4xl print:hidden">Evidence package: {property.name}</h1>

            {/* ---- Builder: not printed ---- */}
            <section aria-labelledby="builder-heading" className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm print:hidden">
                <h2 id="builder-heading" className="text-xl font-semibold">
                    Choose what to include
                </h2>

                {allReports.length === 0 ? (
                    <p className="mt-3 text-stone-700">
                        This property has no condition reports yet.{" "}
                        <Link href={`/properties/${property.id}/condition/new`} className="font-semibold text-teal-700 hover:underline">
                            Record a walkthrough
                        </Link>{" "}
                        first, then come back to build the package.
                    </p>
                ) : (
                    <form method="get" className="mt-4">
                        <input type="hidden" name="chosen" value="1" />
                        <fieldset>
                            <legend className="text-sm font-semibold text-stone-800">Condition reports</legend>
                            <ul className="mt-2 space-y-2">
                                {allReports.map((report) => (
                                    <li key={report.id}>
                                        <label className="flex items-center gap-3 text-stone-800">
                                            <input
                                                type="checkbox"
                                                name="r"
                                                value={report.id}
                                                defaultChecked={!selectedIds || selectedIds.includes(report.id)}
                                                className="h-5 w-5 accent-teal-700"
                                            />
                                            {report.type === "move-in" ? "Move-in" : "Move-out"} report,{" "}
                                            {formatDate(report.reportDate)} ({report.observations.length}{" "}
                                            {report.observations.length === 1 ? "room" : "rooms"})
                                        </label>
                                    </li>
                                ))}
                            </ul>
                        </fieldset>

                        <label className="mt-4 flex items-center gap-3 text-stone-800">
                            <input type="checkbox" name="photos" defaultChecked={includePhotos} className="h-5 w-5 accent-teal-700" />
                            Include photos
                        </label>

                        <div className="mt-5 flex flex-wrap gap-3">
                            <button
                                type="submit"
                                className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                            >
                                Update package
                            </button>
                            {reports.length > 0 && <PrintButton />}
                        </div>
                    </form>
                )}
            </section>

            {/* ---- The document itself ---- */}
            <article aria-labelledby="package-title" className="mt-8 rounded-xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10 print:mt-0 print:border-0 print:p-0 print:shadow-none">
                <header className="border-b-2 border-stone-800 pb-4">
                    <p className="text-sm font-semibold tracking-wide text-teal-700 uppercase">RentLog evidence package</p>
                    <h2 id="package-title" className="mt-1 text-3xl font-bold">
                        {property.name}: condition record
                    </h2>
                    <p className="mt-2 text-sm text-stone-700">
                        Prepared by {renter} on <time dateTime={generated}>{formatDate(generated)}</time>
                    </p>
                </header>

                <section aria-labelledby="property-heading" className="mt-6">
                    <h3 id="property-heading" className="text-xl font-semibold">Property and lease</h3>
                    <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                        <div>
                            <dt className="font-semibold text-stone-800">Address</dt>
                            <dd className="text-stone-800">{location}</dd>
                        </div>
                        <div>
                            <dt className="font-semibold text-stone-800">Landlord</dt>
                            <dd className="text-stone-800">{property.landlordName ?? "Not recorded"}</dd>
                        </div>
                        <div>
                            <dt className="font-semibold text-stone-800">Lease</dt>
                            <dd className="text-stone-800">
                                {formatDate(property.leaseStart, "short")} to{" "}
                                {property.leaseEnd ? formatDate(property.leaseEnd, "short") : "ongoing"}
                            </dd>
                        </div>
                        <div>
                            <dt className="font-semibold text-stone-800">Monthly rent</dt>
                            <dd className="text-stone-800">
                                {property.monthlyRentCents === null
                                    ? "Not recorded"
                                    : formatRent(property.monthlyRentCents, property.currency)}
                            </dd>
                        </div>
                    </dl>
                </section>

                {reports.length === 0 ? (
                    <p className="mt-8 rounded-lg border border-stone-200 bg-stone-50 p-6 text-center text-stone-700">
                        No reports are selected. Tick at least one report above and choose Update package.
                    </p>
                ) : (
                    <>
                        {comparison && (
                            <section aria-labelledby="compare-heading" className="mt-8 break-inside-avoid">
                                <h3 id="compare-heading" className="text-xl font-semibold">Move-in compared with move-out</h3>
                                <p className="mt-1 text-sm text-stone-700">
                                    {formatDate(comparison.moveIn.reportDate)} compared with{" "}
                                    {formatDate(comparison.moveOut.reportDate)}.{" "}
                                    {worseRooms.length === 0
                                        ? "No room is in worse condition at move-out."
                                        : `${worseRooms.length} ${worseRooms.length === 1 ? "room is" : "rooms are"} in worse condition at move-out.`}
                                </p>
                                <div className="mt-3 overflow-x-auto">
                                    <table className="w-full border-collapse text-left text-sm">
                                        <caption className="sr-only">Condition of each room at move-in and move-out</caption>
                                        <thead>
                                            <tr className="border-b-2 border-stone-800">
                                                <th scope="col" className="py-2 pr-4 font-semibold">Room</th>
                                                <th scope="col" className="py-2 pr-4 font-semibold">Move-in</th>
                                                <th scope="col" className="py-2 pr-4 font-semibold">Move-out</th>
                                                <th scope="col" className="py-2 font-semibold">Change</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {comparison.rooms.map((room) => (
                                                <tr key={room.room} className="border-b border-stone-200">
                                                    <th scope="row" className="py-2 pr-4 font-semibold">{room.room}</th>
                                                    <td className="py-2 pr-4">
                                                        {room.moveIn ? <ConditionBadge condition={room.moveIn} /> : "Not checked"}
                                                    </td>
                                                    <td className="py-2 pr-4">
                                                        {room.moveOut ? <ConditionBadge condition={room.moveOut} /> : "Not checked"}
                                                    </td>
                                                    <td className={`py-2 ${room.worse ? "font-semibold text-red-700" : "text-stone-800"}`}>
                                                        {room.worse ? "Worse" : room.moveIn && room.moveOut ? "Same or better" : "—"}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}

                        <section aria-labelledby="reports-heading" className="mt-8">
                            <h3 id="reports-heading" className="text-xl font-semibold">Condition reports</h3>
                            {reports.map((report, index) => (
                                <PackageReportSection
                                    key={report.id}
                                    report={report}
                                    number={index + 1}
                                    includePhotos={includePhotos}
                                />
                            ))}
                        </section>

                        <section aria-labelledby="sign-heading" className="mt-12 break-inside-avoid">
                            <h3 id="sign-heading" className="text-xl font-semibold">Declaration</h3>
                            <p className="mt-2 text-sm text-stone-800">
                                I confirm that these reports and photos were recorded on the dates shown and are a true
                                record of the property&apos;s condition.
                            </p>
                            <div className="mt-10 grid gap-10 text-sm sm:grid-cols-2">
                                <p className="border-t border-stone-800 pt-2">Tenant: {renter}</p>
                                <p className="border-t border-stone-800 pt-2">
                                    Landlord: {property.landlordName ?? ""}
                                </p>
                            </div>
                        </section>
                    </>
                )}
            </article>
        </>
    );
}

function PackageSkeleton() {
    return (
        <div aria-busy="true">
            <span className="sr-only">Loading the evidence package…</span>
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="mt-8 h-96 rounded-xl" />
        </div>
    );
}

export default function EvidencePackagePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
    return (
        <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 print:max-w-none print:p-0">
            <Link href="/packages" className="text-sm font-medium text-teal-700 hover:underline print:hidden">
                ← All evidence packages
            </Link>
            <div className="mt-4 print:mt-0">
                <Suspense fallback={<PackageSkeleton />}>
                    <PackageContent params={params} searchParams={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}
