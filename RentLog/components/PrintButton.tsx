"use client";

interface PrintButtonProps {
    label?: string;
}

/** Opens the browser's print dialog, where the package can also be saved as a PDF. */
export default function PrintButton({ label = "Print or save as PDF" }: PrintButtonProps) {
    return (
        <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 print:hidden"
        >
            {label}
        </button>
    );
}
