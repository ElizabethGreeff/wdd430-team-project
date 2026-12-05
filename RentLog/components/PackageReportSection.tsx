import Image from "next/image";
import ConditionBadge from "@/components/ConditionBadge";
import type { ConditionReportDTO } from "@/lib/types";

interface PackageReportSectionProps {
    report: ConditionReportDTO;
    /** Section number in the package, e.g. 2 → "Report 2". */
    number: number;
    includePhotos: boolean;
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
    });
}

/** One condition report laid out for printing: a room table, then the photos room by room. */
export default function PackageReportSection({ report, number, includePhotos }: PackageReportSectionProps) {
    const title = report.type === "move-in" ? "Move-in report" : "Move-out report";
    const headingId = `package-report-${report.id}`;
    const withPhotos = report.observations.filter((o) => o.photoUrls.length > 0);

    return (
        <section aria-labelledby={headingId} className="mt-10">
            {/* Heading and room table stay together on one printed page. */}
            <div className="break-inside-avoid">
            <h4 id={headingId} className="text-lg font-semibold">
                Report {number}: {title},{" "}
                <time dateTime={report.reportDate}>{formatDate(report.reportDate)}</time>
            </h4>

            {report.observations.length === 0 ? (
                <p className="mt-3 text-sm text-stone-600">No rooms were recorded in this report.</p>
            ) : (
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                        <caption className="sr-only">Rooms checked in the {title.toLowerCase()}</caption>
                        <thead>
                            <tr className="border-b-2 border-stone-800">
                                <th scope="col" className="py-2 pr-4 font-semibold">Room</th>
                                <th scope="col" className="py-2 pr-4 font-semibold">Condition</th>
                                <th scope="col" className="py-2 pr-4 font-semibold">Notes</th>
                                <th scope="col" className="py-2 font-semibold">Photos</th>
                            </tr>
                        </thead>
                        <tbody>
                            {report.observations.map((o) => (
                                <tr key={o.id} className="break-inside-avoid border-b border-stone-200 align-top">
                                    <th scope="row" className="py-2 pr-4 font-semibold">{o.room}</th>
                                    <td className="py-2 pr-4"><ConditionBadge condition={o.condition} /></td>
                                    <td className="py-2 pr-4 text-stone-800">{o.notes ?? "—"}</td>
                                    <td className="py-2">{o.photoUrls.length}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            </div>

            {includePhotos && withPhotos.length > 0 && (
                <div className="mt-6 space-y-5">
                    {withPhotos.map((o) => (
                        <figure key={o.id} className="break-inside-avoid">
                            <figcaption className="text-sm font-semibold text-stone-800">
                                {o.room} ({formatDate(report.reportDate)})
                            </figcaption>
                            <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {o.photoUrls.map((url, index) => (
                                    <li key={url} className="break-inside-avoid">
                                        {/* Our protected route; unoptimized so no shared copy is ever cached. */}
                                        <Image
                                            src={url}
                                            alt={`${o.room}, ${title.toLowerCase()} photo ${index + 1} of ${o.photoUrls.length}`}
                                            width={320}
                                            height={240}
                                            unoptimized
                                            className="aspect-4/3 w-full rounded-md border border-stone-200 object-cover"
                                        />
                                    </li>
                                ))}
                            </ul>
                        </figure>
                    ))}
                </div>
            )}
        </section>
    );
}
