"use client";

import { useEffect, useState } from "react";
import { formatCents, parseAmountToCents } from "@/lib/expense-calculations";
import type {
  ExpenseCategory,
  ExpenseDTO,
  ReimbursementStatus,
} from "@/lib/types";

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  defaultCurrency?: string;
  onExpenseSaved: (expense: ExpenseDTO) => void;
}

export default function ExpenseModal({
  isOpen,
  onClose,
  propertyId,
  defaultCurrency = "USD",
  onExpenseSaved,
}: ExpenseModalProps) {
  const [description, setDescription] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [currency, setCurrency] = useState(defaultCurrency);
  const [category, setCategory] = useState<ExpenseCategory>("general");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reimbursementStatus, setReimbursementStatus] =
    useState<ReimbursementStatus>("un-submitted");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const previewCents = parseAmountToCents(amountInput);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!description.trim()) {
      setError("Please enter a short description of the maintenance expense.");
      return;
    }

    const amountCents = parseAmountToCents(amountInput);
    if (amountCents === null) {
      setError("Amount must be a valid number greater than 0.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}/maintenance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: description.trim(),
          amountCents,
          currency: currency.toUpperCase(),
          category,
          date,
          reimbursementStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Could not save expense. Please try again.");
        return;
      }

      onExpenseSaved(data);
      setDescription("");
      setAmountInput("");
      onClose();
    } catch {
      setError("Network error while saving expense.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-stone-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <h2
            id="expense-modal-title"
            className="text-xl font-semibold text-stone-900"
          >
            Add Maintenance Expense
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
          >
            ✕
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="exp-desc"
              className="block text-sm font-medium text-stone-800"
            >
              Description *
            </label>
            <input
              id="exp-desc"
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Replacement kitchen sink P-trap"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="exp-amount"
                className="block text-sm font-medium text-stone-800"
              >
                Amount *
              </label>
              <input
                id="exp-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="exp-currency"
                className="block text-sm font-medium text-stone-800"
              >
                Currency
              </label>
              <select
                id="exp-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="ZAR">ZAR (R)</option>
              </select>
            </div>
          </div>

          {/* Real-Time Currency Calculation Preview */}
          <div className="rounded-lg bg-stone-50 border border-stone-200 px-4 py-2.5 flex items-center justify-between text-sm">
            <span className="text-stone-600">Recorded ledger value:</span>
            <span className="font-semibold text-stone-900">
              {previewCents !== null
                ? formatCents(previewCents, currency)
                : "—"}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="exp-category"
                className="block text-sm font-medium text-stone-800"
              >
                Category
              </label>
              <select
                id="exp-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
              >
                <option value="general">General Maintenance</option>
                <option value="plumbing">Plumbing</option>
                <option value="electrical">Electrical</option>
                <option value="HVAC">HVAC</option>
                <option value="appliances">Appliances</option>
                <option value="landscaping">Landscaping</option>
                <option value="roofing">Roofing</option>
                <option value="flooring">Flooring</option>
                <option value="painting">Painting</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="exp-date"
                className="block text-sm font-medium text-stone-800"
              >
                Date *
              </label>
              <input
                id="exp-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="exp-status"
              className="block text-sm font-medium text-stone-800"
            >
              Reimbursement Status
            </label>
            <select
              id="exp-status"
              value={reimbursementStatus}
              onChange={(e) =>
                setReimbursementStatus(e.target.value as ReimbursementStatus)
              }
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
            >
              <option value="un-submitted">Un-submitted</option>
              <option value="submitted">Submitted to Landlord</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="reimbursed">Reimbursed</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
