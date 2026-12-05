import "server-only";
import { del, put } from "@vercel/blob";

// Photos live in a PRIVATE Vercel Blob store: nobody can open them by URL. MongoDB keeps only
// each photo's pathname, and the browser gets them through /api/condition-photos/..., which
// checks who is signed in first (see app/api/condition-photos).
// Locally, pull the token into RentLog/.env.local with `vercel env pull`.

export function isPhotoStorageConfigured(): boolean {
    // On Vercel the store connects with OIDC (BLOB_STORE_ID); locally we use the read-write token.
    return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

/** A safe file name for storage: lowercase letters, digits and dashes only. */
function safeName(name: string): string {
    const dot = name.lastIndexOf(".");
    const base = (dot > 0 ? name.slice(0, dot) : name).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
    const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "jpg";
    return `${base || "photo"}.${ext}`;
}

/**
 * Uploads one photo to the private store and returns its PATHNAME (not a URL).
 * The pathname is what we save in MongoDB.
 */
export async function uploadConditionPhoto(
    file: File,
    folder: { userId: string; propertyId: string; room: string }
): Promise<string> {
    const room = folder.room.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const pathname = `condition-reports/${folder.userId}/${folder.propertyId}/${room}/${safeName(file.name)}`;
    const blob = await put(pathname, file, {
        access: "private",
        addRandomSuffix: true,
        contentType: file.type,
    });
    return blob.pathname;
}

/** Best-effort cleanup when a report can't be saved after some photos were uploaded. */
export async function deleteConditionPhotos(pathnames: string[]): Promise<void> {
    if (pathnames.length === 0) return;
    try {
        await del(pathnames);
    } catch (error) {
        console.error("Could not remove orphaned photos:", error);
    }
}
