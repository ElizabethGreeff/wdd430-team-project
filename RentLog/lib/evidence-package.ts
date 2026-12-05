import "server-only";
import { getPropertyById } from "@/lib/properties";
import { getConditionReports } from "@/lib/condition-reports";
import type { ConditionRating, ConditionReportDTO, PropertyDTO } from "@/lib/types";

/** Worst last, so a higher number means a worse condition. */
const RANK: Record<ConditionRating, number> = { excellent: 0, good: 1, fair: 2, poor: 3, damaged: 4 };

export interface RoomComparison {
    room: string;
    moveIn: ConditionRating | null;
    moveOut: ConditionRating | null;
    /** true when the room is in worse condition at move-out than at move-in. */
    worse: boolean;
}

export interface EvidencePackage {
    property: PropertyDTO;
    /** Every report for the property, newest first (for the "choose reports" list). */
    allReports: ConditionReportDTO[];
    /** The reports going into the package, oldest first (the order a landlord reads them). */
    reports: ConditionReportDTO[];
    /** Move-in vs move-out, room by room; null unless the package has both kinds of report. */
    comparison: { moveIn: ConditionReportDTO; moveOut: ConditionReportDTO; rooms: RoomComparison[] } | null;
}

/**
 * Everything needed to print an evidence package for one of the user's properties.
 * `selectedIds` limits the package to those reports; when it's undefined every report is included.
 * Returns null when the property doesn't exist or isn't this user's.
 */
export async function getEvidencePackage(
    userId: string,
    propertyId: string,
    selectedIds?: string[]
): Promise<EvidencePackage | null> {
    const property = await getPropertyById(userId, propertyId);
    if (!property) return null;

    const allReports = await getConditionReports(userId, propertyId);
    const reports = allReports
        .filter((report) => !selectedIds || selectedIds.includes(report.id))
        .toReversed();

    // Compare the earliest move-in with the latest move-out in the package.
    const moveIn = reports.find((r) => r.type === "move-in");
    const moveOut = reports.findLast((r) => r.type === "move-out");
    let comparison: EvidencePackage["comparison"] = null;

    if (moveIn && moveOut) {
        const rooms = [...new Set([...moveIn.observations, ...moveOut.observations].map((o) => o.room))];
        comparison = {
            moveIn,
            moveOut,
            rooms: rooms.map((room) => {
                const before = moveIn.observations.find((o) => o.room === room)?.condition ?? null;
                const after = moveOut.observations.find((o) => o.room === room)?.condition ?? null;
                return {
                    room,
                    moveIn: before,
                    moveOut: after,
                    worse: before !== null && after !== null && RANK[after] > RANK[before],
                };
            }),
        };
    }

    return { property, allReports, reports, comparison };
}
