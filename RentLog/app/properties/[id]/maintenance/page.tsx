"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import CurrencyTotals from "@/components/CurrencyTotals";
import ExpenseModal from "@/components/ExpenseModal";
import { formatCents } from "@/lib/expense-calculations";
import type { ExpenseDTO, ReimbursementStatus } from "@/lib/types";

function getStatusBadgeClass(status: ReimbursementStatus): string {
  switch (status) {
    case "reimbursed":
    case "approved":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "rejected":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-amber-100 text-amber-800 border-amber-200";
  }
}

function MaintenanceLedgerContent() {
  const params = useParams<{ id: string }>();
  const propertyId = params.id;

  const [propertyName, setPropertyName] = useState<string>("");
  const [propertyCurrency, setPropertyCurrency] = useState<string>("USD");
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
          setPropertyName(data.propertyName || "");
          setPropertyCurrency(data.propertyCurrency || "USD");
          setExpenses(data.expenses || []);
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

  async function handleStatusChange(
    expenseId: string,
    nextStatus: ReimbursementStatus,
  ) {
    setError(null);
    try {
      const res = await fetch(
        `/api/properties/${propertyId}/maintenance/${expenseId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reimbursementStatus: nextStatus }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to update status.");
        return;
      }
      setExpenses((prev) =>
        prev.map((item) => (item.id === expenseId ? data : item)),
      );
    } catch {
      setError("Network error while updating status.");
    }
  }

  async function handleDelete(expenseId: string) {
    setError(null);
    try {
      const res = await fetch(
        `/api/properties/${propertyId}/maintenance/${expenseId}`,
        {
          method: "DELETE",
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to delete expense.");
        return;
      }
      setExpenses((prev) => prev.filter((item) => item.id !== expenseId));
    } catch {
      setError("Network error while deleting expense.");
    }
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
            {propertyName
              ? `${propertyName} — Maintenance Expenses`
              : "Maintenance Expenses"}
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
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {expenses.map((expense) => {
                    const isLocked =
                      expense.reimbursementStatus === "approved" ||
                      expense.reimbursementStatus === "reimbursed";

                    return (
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
                          <select
                            aria-label={`Status for ${expense.description}`}
                            value={expense.reimbursementStatus}
                            onChange={(e) =>
                              handleStatusChange(
                                expense.id,
                                e.target.value as ReimbursementStatus,
                              )
                            }
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize focus:outline-none ${getStatusBadgeClass(
                              expense.reimbursementStatus,
                            )}`}
                          >
                            <option value="un-submitted">Un-submitted</option>
                            <option value="submitted">Submitted</option>
                            <option value="approved">Approved</option>
                            <option value="reimbursed">Reimbursed</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-stone-900">
                          {formatCents(expense.amountCents, expense.currency)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleDelete(expense.id)}
                            title={
                              isLocked
                                ? "Approved or reimbursed expenses cannot be deleted"
                                : `Delete ${expense.description}`
                            }
                            className="rounded-md px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-stone-400 disabled:hover:bg-transparent"
                          >
                            {isLocked ? "Locked" : "Delete"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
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
        defaultCurrency={propertyCurrency}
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
