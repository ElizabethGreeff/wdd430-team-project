"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import CurrencyTotals from "@/components/CurrencyTotals";
import ExpenseModal from "@/components/ExpenseModal";
import { formatCents } from "@/lib/expense-calculations";
import type { ExpenseDTO } from "@/lib/types";

function MaintenanceLedgerContent() {
  const params = useParams<{ id: string }>();
  const propertyId = params.id;

  const [expenses, setExpenses] = useState<ExpenseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!propertyId) return;
    let active = true;

    async function loadExpenses() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/properties/${propertyId}/maintenance`);
        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          setError(data.message || "Failed to load expenses.");
        } else {
          setExpenses(data);
        }
      } catch {
        if (active) setError("Network error while loading expenses.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadExpenses();
    return () => {
      active = false;
    };
  }, [propertyId]);

  function handleExpenseSaved(newExpense: ExpenseDTO) {
    setExpenses((prev) => [newExpense, ...prev]);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/properties"
            className="text-sm font-medium text-stone-600 hover:text-stone-900"
          >
            &larr; Back to Properties
          </Link>
          <h1 className="mt-2 text-3xl font-semibold text-stone-900">
            Maintenance Expenses
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Track out-of-pocket repairs and reimbursement totals grouped by
            currency.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-800 transition-colors"
        >
          + Add Expense
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          Loading expense records...
        </div>
      ) : (
        <>
          <CurrencyTotals expenses={expenses} />

          {expenses.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-10 text-center shadow-sm">
              <h2 className="text-lg font-semibold text-stone-900">
                No maintenance expenses yet
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                Click &ldquo;+ Add Expense&rdquo; to record your first repair or
                supply receipt.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold uppercase tracking-wider text-stone-600">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {expenses.map((expense) => (
                    <tr key={expense.id} className="hover:bg-stone-50/60">
                      <td className="whitespace-nowrap px-4 py-3 text-stone-600">
                        {new Date(expense.date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          timeZone: "UTC",
                        })}
                      </td>
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {expense.description}
                      </td>
                      <td className="px-4 py-3 capitalize text-stone-600">
                        {expense.category}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium capitalize text-stone-700">
                          {expense.reimbursementStatus}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-stone-900">
                        {formatCents(expense.amountCents, expense.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <ExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        propertyId={propertyId}
        onExpenseSaved={handleExpenseSaved}
      />
    </>
  );
}

export default function PropertyMaintenancePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <Suspense
        fallback={
          <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
            Loading maintenance ledger...
          </div>
        }
      >
        <MaintenanceLedgerContent />
      </Suspense>
    </main>
  );
}
