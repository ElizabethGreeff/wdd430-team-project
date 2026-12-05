// Shrinks photos in the browser before they are uploaded.
//
// Phone photos are usually 3–8 MB, but a report is sent in one request and Vercel caps requests
// at 4.5 MB. Resizing to 1600 px on the long side and saving as JPEG keeps plenty of detail for a
// condition report (scuffs, stains, cracks) while bringing most photos down to a few hundred KB.

/** Longest side, in pixels, after resizing. */
const MAX_DIMENSION = 1600;
/** JPEG quality: 0.82 keeps detail sharp at a fraction of the size. */
const JPEG_QUALITY = 0.82;

export interface CompressedPhoto {
    file: File;
    /** True when the browser couldn't read the image (e.g. HEIC in Chrome); the original is returned. */
    unreadable: boolean;
}

/** "IMG_1234.HEIC" → "IMG_1234.jpg" */
function toJpegName(name: string): string {
    const dot = name.lastIndexOf(".");
    return `${dot > 0 ? name.slice(0, dot) : name || "photo"}.jpg`;
}

async function decode(file: File): Promise<ImageBitmap | null> {
    try {
        // imageOrientation keeps phone photos the right way up (EXIF rotation).
        return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
        return null;
    }
}

/**
 * Resizes and re-encodes one photo as JPEG. Returns the original file when it is already small
 * and not larger than the limit, or when the browser can't decode it (the normal checks then
 * explain what's wrong).
 */
export async function compressPhoto(file: File, maxBytes: number): Promise<CompressedPhoto> {
    if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
        return { file, unreadable: false }; // Not an image: let the normal type check report it.
    }

    const bitmap = await decode(file);
    if (!bitmap) return { file, unreadable: true };

    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const alreadySmall = scale === 1 && file.size <= maxBytes / 4 && file.type === "image/jpeg";
    if (alreadySmall) {
        bitmap.close();
        return { file, unreadable: false };
    }

    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
        bitmap.close();
        return { file, unreadable: false };
    }
    // JPEG has no transparency: paint white first so transparent PNG areas don't turn black.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob) return { file, unreadable: false };

    // Keep whichever is smaller (a tiny PNG icon can grow when turned into a JPEG).
    if (blob.size >= file.size && file.size <= maxBytes) return { file, unreadable: false };

    return {
        file: new File([blob], toJpegName(file.name), { type: "image/jpeg", lastModified: file.lastModified }),
        unreadable: false,
    };
}
