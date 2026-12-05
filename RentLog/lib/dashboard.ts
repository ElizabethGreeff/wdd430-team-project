import "server-only";
import { isValidObjectId, type Types } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import ConditionReport from "@/models/ConditionReport";
import Property from "@/models/Property";
import User from "@/models/User";
import type { ReportType } from "@/lib/types";

export interface DashboardProperty {
    id: string;
    name: string;
    city: string;
    reportCount: number;
    /** ISO date of the newest condition report, or null when there are none yet. */
    lastReportDate: string | null;
}

export interface DashboardReport {
    id: string;
    propertyId: string;
    propertyName: string;
    type: ReportType;
    reportDate: string;
    roomCount: number;
    photoCount: number;
}

export interface DashboardData {
    name: string;
    email: string;
    memberSince: string | null;
    totals: { properties: number; reports: number; photos: number };
    properties: DashboardProperty[];
    recentReports: DashboardReport[];
}

interface LeanUser {
    name: string;
    email: string;
    createdAt?: Date;
}

interface LeanProperty {
    _id: Types.ObjectId;
    name: string;
    city: string;
}

interface LeanReport {
    _id: Types.ObjectId;
    propertyId: Types.ObjectId;
    type: ReportType;
    reportDate: Date;
    observations: { photoUrls?: string[] }[];
}

/**
 * Everything the dashboard shows, for one renter only: every query filters by userId.
 * Returns null if the account no longer exists.
 */
export async function getDashboardData(userId: string): Promise<DashboardData | null> {
    if (!isValidObjectId(userId)) return null;

    await connectToDatabase();

    const [user, properties, reports] = await Promise.all([
        User.findById(userId).select("name email createdAt").lean<LeanUser | null>(),
        Property.find({ userId }).select("name city").sort({ name: 1 }).lean<LeanProperty[]>(),
        ConditionReport.find({ userId })
            .select("propertyId type reportDate observations.photoUrls")
            .sort({ reportDate: -1 })
            .lean<LeanReport[]>(),
    ]);
    if (!user) return null;

    const propertyNames = new Map(properties.map((p) => [p._id.toString(), p.name]));
    const photosIn = (report: LeanReport) =>
        report.observations.reduce((sum, observation) => sum + (observation.photoUrls?.length ?? 0), 0);

    return {
        name: user.name,
        email: user.email,
        memberSince: user.createdAt ? user.createdAt.toISOString() : null,
        totals: {
            properties: properties.length,
            reports: reports.length,
            photos: reports.reduce((sum, report) => sum + photosIn(report), 0),
        },
        properties: properties.map((property) => {
            const own = reports.filter((r) => r.propertyId.toString() === property._id.toString());
            return {
                id: property._id.toString(),
                name: property.name,
                city: property.city,
                reportCount: own.length,
                // reports are sorted newest first, so the first match is the latest
                lastReportDate: own[0]?.reportDate.toISOString() ?? null,
            };
        }),
        recentReports: reports.slice(0, 5).map((report) => ({
            id: report._id.toString(),
            propertyId: report.propertyId.toString(),
            propertyName: propertyNames.get(report.propertyId.toString()) ?? "Deleted property",
            type: report.type,
            reportDate: report.reportDate.toISOString(),
            roomCount: report.observations.length,
            photoCount: photosIn(report),
        })),
    };
}
