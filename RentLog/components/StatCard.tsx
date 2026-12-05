interface StatCardProps {
    label: string;
    value: number;
    /** Optional short note under the number, e.g. "across 3 properties". */
    detail?: string;
}

/** One headline number on the dashboard (properties, reports, photos…). */
export default function StatCard({ label, value, detail }: StatCardProps) {
    return (
        <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <dt className="text-sm font-semibold text-stone-600">{label}</dt>
            <dd className="mt-1 font-heading text-3xl font-bold text-teal-700">{value}</dd>
            {detail && <dd className="mt-1 text-xs text-stone-600">{detail}</dd>}
        </div>
    );
}
