import {
  calculateCurrencyTotals,
  formatCents,
} from "@/lib/expense-calculations";
import type { ExpenseDTO } from "@/lib/types";

interface CurrencyTotalsProps {
  expenses: ExpenseDTO[];
}

export default function CurrencyTotals({ expenses }: CurrencyTotalsProps) {
  const summaries = calculateCurrencyTotals(expenses);

  if (summaries.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Expense Totals by Currency"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {summaries.map((summary) => (
        <div
          key={summary.currency}
          className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Total ({summary.currency})
            </span>
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">
              {summary.count} {summary.count === 1 ? "item" : "items"}
            </span>
          </div>

          <p className="mt-2 font-heading text-2xl font-bold text-stone-900">
            {formatCents(summary.totalCents, summary.currency)}
          </p>

          <dl className="mt-4 space-y-1 border-t border-stone-100 pt-3 text-xs">
            <div className="flex justify-between">
              <dt className="text-stone-600">Pending reimbursement</dt>
              <dd className="font-medium text-amber-700">
                {formatCents(summary.pendingCents, summary.currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Reimbursed</dt>
              <dd className="font-medium text-emerald-700">
                {formatCents(summary.reimbursedCents, summary.currency)}
              </dd>
            </div>
            {summary.rejectedCents > 0 && (
              <div className="flex justify-between">
                <dt className="text-stone-600">Rejected</dt>
                <dd className="font-medium text-red-700">
                  {formatCents(summary.rejectedCents, summary.currency)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      ))}
    </section>
  );
}
