import type mongoose from "mongoose";
import type { ExpenseDTO } from "./types";

export function toExpenseDTO(doc: {
  _id: mongoose.Types.ObjectId;
  propertyId: mongoose.Types.ObjectId;
  date: Date;
  description: string;
  category: string;
  amountCents: number;
  currency: string;
  receiptUrls: string[];
  reimbursementStatus: string;
}): ExpenseDTO {
  return {
    id: doc._id.toString(),
    propertyId: doc.propertyId.toString(),
    date: doc.date.toISOString(),
    description: doc.description,
    category: doc.category as ExpenseDTO["category"],
    amountCents: doc.amountCents,
    currency: doc.currency,
    receiptUrls: doc.receiptUrls ?? [],
    reimbursementStatus:
      doc.reimbursementStatus as ExpenseDTO["reimbursementStatus"],
  };
}
