import type { CurrencyTotalSummary, ExpenseDTO } from "./types";

/**
 * Safely converts a decimal string or number (e.g., "45.50") into positive integer cents (4550).
 * Uses Number() instead of parseFloat() so trailing text like "12abc" is rejected.
 */
export function parseAmountToCents(input: string | number): number | null {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return null;
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric) || numeric <= 0) return null;
    return Math.round(numeric * 100);
  }

  if (!Number.isFinite(input) || input <= 0) {
    return null;
  }
  return Math.round(input * 100);
}

/**
 * Formats integer cents into a localized currency string (e.g., 4550, "USD" -> "$45.50").
 */
export function formatCents(cents: number, currency: string = "USD"): string {
  try {
    return (cents / 100).toLocaleString("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    });
  } catch {
    return `${currency.toUpperCase()} ${(cents / 100).toFixed(2)}`;
  }
}

/**
 * Aggregates expense totals dynamically grouped by currency (Spec FR-009).
 * Rejected expenses are tracked separately so they do not inflate pending reimbursement totals.
 */
export function calculateCurrencyTotals(
  expenses: Pick<
    ExpenseDTO,
    "amountCents" | "currency" | "reimbursementStatus"
  >[],
): CurrencyTotalSummary[] {
  const grouped = new Map<string, CurrencyTotalSummary>();

  for (const item of expenses) {
    const code = (item.currency || "USD").toUpperCase();
    const existing = grouped.get(code) ?? {
      currency: code,
      totalCents: 0,
      reimbursedCents: 0,
      pendingCents: 0,
      rejectedCents: 0,
      count: 0,
    };

    existing.totalCents += item.amountCents;
    existing.count += 1;

    if (item.reimbursementStatus === "reimbursed") {
      existing.reimbursedCents += item.amountCents;
    } else if (item.reimbursementStatus === "rejected") {
      existing.rejectedCents += item.amountCents;
    } else {
      existing.pendingCents += item.amountCents;
    }

    grouped.set(code, existing);
  }

  return Array.from(grouped.values()).sort((a, b) =>
    a.currency.localeCompare(b.currency),
  );
}
