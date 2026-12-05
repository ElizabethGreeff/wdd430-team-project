import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUserId } from "@/lib/current-user";
import { deleteConditionReport, updateConditionReport } from "@/lib/condition-reports";
import { deleteConditionPhotos } from "@/lib/photo-storage";
import type { ApiError, ConditionReportDTO } from "@/lib/types";

type RouteContext = {
    params: Promise<{ reportId: string }>;
};

const UpdateSchema = z.object({
    type: z.enum(["move-in", "move-out"], { error: "Choose move-in or move-out." }),
    reportDate: z.iso
        .date({ error: "Enter the date of the walkthrough.", abort: true })
        .refine((value) => new Date(`${value}T00:00:00Z`) <= new Date(), {
            error: "The walkthrough date can't be in the future.",
        }),
    observations: z
        .array(
            z.object({
                id: z.string().regex(/^[a-f0-9]{24}$/i, { error: "Unknown room." }),
                condition: z.enum(["excellent", "good", "fair", "poor", "damaged"], {
                    error: "Choose a condition.",
                }),
                notes: z.string().trim().max(1000, { error: "Keep notes under 1,000 characters." }),
            })
        )
        .max(50),
});

function error(message: string, status: number): NextResponse<ApiError> {
    return NextResponse.json({ message }, { status });
}

const isReportId = (id: string) => /^[a-f0-9]{24}$/i.test(id);

// PATCH /api/condition-reports/:reportId → change the type, date, and each room's condition and notes
export async function PATCH(
    request: Request,
    context: RouteContext
): Promise<NextResponse<ConditionReportDTO | (ApiError & { errors?: Record<string, string[]> })>> {
    const { reportId } = await context.params;
    if (!isReportId(reportId)) return error("Report not found.", 404);

    try {
        const userId = await getApiUserId();
        if (!userId) return error("Sign in to continue.", 401);

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return error("The request body must be JSON.", 400);
        }

        const parsed = UpdateSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                {
                    message: "Please fix the highlighted fields and try again.",
                    errors: z.flattenError(parsed.error).fieldErrors,
                },
                { status: 400 }
            );
        }

        const updated = await updateConditionReport(userId, reportId, {
            type: parsed.data.type,
            reportDate: new Date(`${parsed.data.reportDate}T00:00:00Z`),
            observations: parsed.data.observations,
        });
        // Same 404 whether the report doesn't exist or belongs to someone else.
        if (!updated) return error("Report not found.", 404);

        return NextResponse.json(updated, { status: 200 });
    } catch (caught) {
        console.error("PATCH /api/condition-reports/[reportId] failed:", caught);
        return error("Could not update the report. Please try again.", 500);
    }
}

// DELETE /api/condition-reports/:reportId → remove the report and its photos
export async function DELETE(
    _request: Request,
    context: RouteContext
): Promise<NextResponse<ApiError>> {
    const { reportId } = await context.params;
    if (!isReportId(reportId)) return error("Report not found.", 404);

    try {
        const userId = await getApiUserId();
        if (!userId) return error("Sign in to continue.", 401);

        const photos = await deleteConditionReport(userId, reportId);
        if (!photos) return error("Report not found.", 404);

        // Best effort: the report is already gone, so a storage hiccup shouldn't fail the request.
        await deleteConditionPhotos(photos);

        return NextResponse.json({ message: "Report deleted." }, { status: 200 });
    } catch (caught) {
        console.error("DELETE /api/condition-reports/[reportId] failed:", caught);
        return error("Could not delete the report. Please try again.", 500);
    }
}
