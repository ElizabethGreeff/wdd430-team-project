"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ApiError, ConditionRating, ConditionReportDTO, ReportType } from "@/lib/types";

interface ConditionReportActionsProps {
    report: ConditionReportDTO;
}

type FieldErrors = Record<string, string[] | undefined>;

const CONDITIONS: { value: ConditionRating; label: string }[] = [
    { value: "excellent", label: "Excellent" },
    { value: "good", label: "Good" },
    { value: "fair", label: "Fair" },
    { value: "poor", label: "Poor" },
    { value: "damaged", label: "Damaged" },
];

const inputClass =
    "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/30 aria-[invalid=true]:border-red-700";
const labelClass = "mb-1 block text-sm font-semibold text-stone-800";
const secondaryButton =
    "rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50";

/** Edit and Delete for one condition report. Both go through /api/condition-reports/:id. */
export default function ConditionReportActions({ report }: ConditionReportActionsProps) {
    const router = useRouter();
    const editRef = useRef<HTMLDialogElement>(null);
    const deleteRef = useRef<HTMLDialogElement>(null);

    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [errors, setErrors] = useState<FieldErrors>({});

    const title = report.type === "move-in" ? "move-in report" : "move-out report";
    const ids = `report-${report.id}`;

    function open(dialog: HTMLDialogElement | null) {
        setMessage("");
        setErrors({});
        dialog?.showModal();
    }

    async function handleSave(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const body = {
            type: form.get("type") as ReportType,
            reportDate: String(form.get("reportDate") ?? ""),
            observations: report.observations.map((observation) => ({
                id: observation.id,
                condition: form.get(`condition-${observation.id}`) as ConditionRating,
                notes: String(form.get(`notes-${observation.id}`) ?? ""),
            })),
        };

        setBusy(true);
        setMessage("");
        setErrors({});
        try {
            const response = await fetch(`/api/condition-reports/${report.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            if (!response.ok) {
                const result = (await response.json()) as ApiError & { errors?: FieldErrors };
                setMessage(result.message ?? "Could not update the report.");
                setErrors(result.errors ?? {});
                return;
            }
            editRef.current?.close();
            router.refresh();
        } catch {
            setMessage("A network error occurred. Please try again.");
        } finally {
            setBusy(false);
        }
    }

    async function handleDelete() {
        setBusy(true);
        setMessage("");
        try {
            const response = await fetch(`/api/condition-reports/${report.id}`, { method: "DELETE" });
            if (!response.ok) {
                const result = (await response.json()) as ApiError;
                setMessage(result.message ?? "Could not delete the report.");
                return;
            }
            deleteRef.current?.close();
            router.refresh();
        } catch {
            setMessage("A network error occurred. Please try again.");
        } finally {
            setBusy(false);
        }
    }

    const dateError = errors.reportDate?.[0];

    return (
        <div className="flex gap-2">
            <button type="button" onClick={() => open(editRef.current)} className={secondaryButton}>
                Edit<span className="sr-only"> {title}</span>
            </button>
            <button
                type="button"
                onClick={() => open(deleteRef.current)}
                className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
                Delete<span className="sr-only"> {title}</span>
            </button>

            {/* Native <dialog>: Escape closes it, focus stays inside and returns to the button. */}
            <dialog
                ref={editRef}
                aria-labelledby={`${ids}-edit-title`}
                className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-xl bg-white p-0 text-stone-800 shadow-xl backdrop:bg-black/50"
            >
                <form onSubmit={handleSave} noValidate className="max-h-[85vh] overflow-y-auto p-6">
                    <h2 id={`${ids}-edit-title`} className="text-xl font-semibold text-stone-900">
                        Edit {title}
                    </h2>
                    <p className="mt-1 text-sm text-stone-600">
                        Rooms and photos stay as recorded; you can correct the details below.
                    </p>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor={`${ids}-type`} className={labelClass}>
                                Report type
                            </label>
                            <select id={`${ids}-type`} name="type" defaultValue={report.type} className={inputClass}>
                                <option value="move-in">Move-in</option>
                                <option value="move-out">Move-out</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor={`${ids}-date`} className={labelClass}>
                                Walkthrough date
                            </label>
                            <input
                                id={`${ids}-date`}
                                name="reportDate"
                                type="date"
                                required
                                defaultValue={report.reportDate.slice(0, 10)}
                                aria-invalid={dateError ? true : undefined}
                                aria-describedby={dateError ? `${ids}-date-error` : undefined}
                                className={inputClass}
                            />
                            {dateError && (
                                <p id={`${ids}-date-error`} className="mt-1 text-sm text-red-700">
                                    {dateError}
                                </p>
                            )}
                        </div>
                    </div>

                    {report.observations.length > 0 && (
                        <fieldset className="mt-6 space-y-4">
                            <legend className="text-base font-semibold text-stone-900">Rooms</legend>
                            {report.observations.map((observation) => (
                                <div key={observation.id} className="rounded-lg border border-stone-200 p-4">
                                    <p className="font-semibold text-stone-900">{observation.room}</p>
                                    <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr]">
                                        <div>
                                            <label htmlFor={`${ids}-c-${observation.id}`} className={labelClass}>
                                                Condition
                                            </label>
                                            <select
                                                id={`${ids}-c-${observation.id}`}
                                                name={`condition-${observation.id}`}
                                                defaultValue={observation.condition}
                                                className={inputClass}
                                            >
                                                {CONDITIONS.map((c) => (
                                                    <option key={c.value} value={c.value}>
                                                        {c.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label htmlFor={`${ids}-n-${observation.id}`} className={labelClass}>
                                                Notes <span className="font-normal text-stone-600">(optional)</span>
                                            </label>
                                            <textarea
                                                id={`${ids}-n-${observation.id}`}
                                                name={`notes-${observation.id}`}
                                                rows={2}
                                                maxLength={1000}
                                                defaultValue={observation.notes ?? ""}
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </fieldset>
                    )}

                    {message && (
                        <p role="alert" className="mt-4 text-sm text-red-700">
                            {message}
                        </p>
                    )}

                    <div className="mt-6 flex justify-end gap-3">
                        <button type="button" disabled={busy} onClick={() => editRef.current?.close()} className={secondaryButton}>
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={busy}
                            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                        >
                            {busy ? "Saving..." : "Save changes"}
                        </button>
                    </div>
                </form>
            </dialog>

            <dialog
                ref={deleteRef}
                aria-labelledby={`${ids}-delete-title`}
                className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl bg-white p-6 text-stone-800 shadow-xl backdrop:bg-black/50"
            >
                <h2 id={`${ids}-delete-title`} className="text-xl font-semibold text-stone-900">
                    Delete this {title}?
                </h2>
                <p className="mt-3 text-sm text-stone-600">
                    The report and all of its photos will be removed. This can&apos;t be undone.
                </p>
                {message && (
                    <p role="alert" className="mt-4 text-sm text-red-700">
                        {message}
                    </p>
                )}
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" disabled={busy} onClick={() => deleteRef.current?.close()} className={secondaryButton}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={handleDelete}
                        className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
                    >
                        {busy ? "Deleting..." : "Delete report"}
                    </button>
                </div>
            </dialog>
        </div>
    );
}
