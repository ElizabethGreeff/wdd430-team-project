import { type NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { getApiUserId } from "@/lib/current-user";
import { getPhotoLocation } from "@/lib/condition-reports";
import type { ApiError } from "@/lib/types";

// Old photos (from before this change) were saved as public Blob URLs.
const LEGACY_HOST_SUFFIX = ".public.blob.vercel-storage.com";

// Photos are personal records: only the browser that asked may keep them, and they are never shared.
const PRIVATE_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
};

function error(message: string, status: number): NextResponse<ApiError> {
    return NextResponse.json({ message }, { status });
}

interface RouteContext {
    params: Promise<{ reportId: string; observationId: string; index: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
    try {
        // Who is asking? getApiUserId() returns null when signed out (getCurrentUserId() would
        // redirect by throwing, which the catch below would turn into a 500).
        const userId = await getApiUserId();
        if (!userId) return error("Please sign in to view photos.", 401);

        //Is this photo in one of THIS user's reports? (404, not 403: never reveal it exists.)
        const { reportId, observationId, index } = await params;
        const stored = await getPhotoLocation(userId, reportId, observationId, Number(index));
        if (!stored) return error("Photo not found.", 404);

        //Old public photos: fetch from the public URL, then hand it over only to the owner.
        if (stored.startsWith("https://")) {
            if (!new URL(stored).hostname.endsWith(LEGACY_HOST_SUFFIX)) return error("Photo not found.", 404);
            const upstream = await fetch(stored);
            if (!upstream.ok || !upstream.body) return error("Photo not found.", 404);
            return new NextResponse(upstream.body, {
                headers: {
                    ...PRIVATE_HEADERS,
                    "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
                },
            });
        }

        //New private photos: read from the private store with the server's credentials.
        const result = await get(stored, { access: "private" });
        if (!result || result.statusCode !== 200) return error("Photo not found.", 404);

        return new NextResponse(result.stream, {
            headers: { ...PRIVATE_HEADERS, "Content-Type": result.blob.contentType },
        });
    } catch (caught) {
        console.error("Serving a condition photo failed:", caught);
        return error("Something went wrong loading this photo.", 500);
    }
}