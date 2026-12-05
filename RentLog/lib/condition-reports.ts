import { isValidObjectId, type Types } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import ConditionReport, {
    type ConditionReportDoc,
    type ObservationDoc,
} from "@/models/ConditionReport";
import type { ConditionReportDTO } from "@/lib/types";

// What plain documents look like when they come back from MongoDB with .lean().
type LeanObservation = ObservationDoc & { _id: Types.ObjectId };
type LeanReport = Omit<ConditionReportDoc, "observations"> & {
    _id: Types.ObjectId;
    observations: LeanObservation[];
};

function toConditionReportDTO(report: LeanReport): ConditionReportDTO {
    return {
        id: report._id.toString(),
        propertyId: report.propertyId.toString(),
        type: report.type,
        reportDate: report.reportDate.toISOString(),
        observations: report.observations.map((observation) => ({
            id: observation._id.toString(),
            room: observation.room,
            condition: observation.condition,
            notes: observation.notes ?? null,
            // The database holds storage paths; the browser only ever gets our protected route.
            // (The field keeps its name so the rest of the app doesn't change.)
            photoUrls: (observation.photoUrls ?? []).map(
                (_stored, index) =>
                    `/api/condition-photos/${report._id.toString()}/${observation._id.toString()}/${index}`
            ),
        })),
    };
}

/**
 * All condition reports for one property, newest first.
 * Filtered by userId as well as propertyId, so a renter can never read another renter's reports.
 * Callers should check the property exists for this user first (see getPropertyById).
 */
export async function getConditionReports(
    userId: string,
    propertyId: string
): Promise<ConditionReportDTO[]> {
    if (!isValidObjectId(propertyId)) return [];

    await connectToDatabase();

    const reports = await ConditionReport.find({ userId, propertyId })
        .sort({ reportDate: -1 })
        .lean<LeanReport[]>();

    return reports.map(toConditionReportDTO);
}

/**
 * The stored location of one photo, but only if it belongs to a report owned by this user.
 * Returns null for anything else (bad ids, someone else's report, missing photo), so the
 * route can answer 404 without revealing whether the photo exists.
 */
export async function getPhotoLocation(
    userId: string,
    reportId: string,
    observationId: string,
    index: number
): Promise<string | null> {
    if (!isValidObjectId(reportId) || !isValidObjectId(observationId)) return null;
    if (!Number.isInteger(index) || index < 0) return null;

    await connectToDatabase();

    // userId in the filter is the ownership check.
    const report = await ConditionReport.findOne({ _id: reportId, userId })
        .select("observations")
        .lean<LeanReport | null>();
    if (!report) return null;

    const observation = report.observations.find((o) => o._id.toString() === observationId);
    return observation?.photoUrls?.[index] ?? null;
}

/** What a new report contains (the user and property come from the caller). */
export interface NewConditionReport {
    type: ConditionReportDoc["type"];
    reportDate: Date;
    observations: ObservationDoc[];
}

/**
 * Saves a new report for one of the user's properties and returns its id.
 * Callers must check that the property belongs to the user first (see getPropertyById).
 */
export async function createConditionReport(
    userId: string,
    propertyId: string,
    report: NewConditionReport
): Promise<string> {
    await connectToDatabase();

    const created = await ConditionReport.create({
        userId,
        propertyId,
        type: report.type,
        reportDate: report.reportDate,
        observations: report.observations,
    });

    return created._id.toString();
}

/** What can be changed on a saved report. Rooms and photos stay as recorded. */
export interface ConditionReportUpdate {
    type: ConditionReportDoc["type"];
    reportDate: Date;
    observations: { id: string; condition: ObservationDoc["condition"]; notes: string }[];
}

/**
 * Updates one of the user's reports and returns it, or null when it isn't theirs (or doesn't exist).
 * Rooms not listed in the update keep their current values.
 */
export async function updateConditionReport(
    userId: string,
    reportId: string,
    update: ConditionReportUpdate
): Promise<ConditionReportDTO | null> {
    if (!isValidObjectId(reportId)) return null;

    await connectToDatabase();

    // userId in the filter is the ownership check.
    const report = await ConditionReport.findOne({ _id: reportId, userId });
    if (!report) return null;

    report.type = update.type;
    report.reportDate = update.reportDate;
    for (const change of update.observations) {
        const observation = report.observations.find(
            (o) => (o as ObservationDoc & { _id: Types.ObjectId })._id.toString() === change.id
        );
        if (!observation) continue;
        observation.condition = change.condition;
        observation.notes = change.notes || undefined;
    }

    await report.save();
    return toConditionReportDTO(report.toObject() as unknown as LeanReport);
}

/**
 * Deletes one of the user's reports. Returns the stored photo locations so the caller can
 * remove the files too, or null when the report isn't theirs (or doesn't exist).
 */
export async function deleteConditionReport(
    userId: string,
    reportId: string
): Promise<string[] | null> {
    if (!isValidObjectId(reportId)) return null;

    await connectToDatabase();

    const deleted = await ConditionReport.findOneAndDelete({ _id: reportId, userId }).lean<LeanReport | null>();
    if (!deleted) return null;

    return deleted.observations.flatMap((o) => o.photoUrls ?? []);
}
