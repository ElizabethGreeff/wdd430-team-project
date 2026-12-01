import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getCurrentUserId } from "@/lib/current-user";
import Property from "@/models/Property";
import Expense from "@/models/Expense";
import type { ApiError, ExpenseDTO } from "@/lib/types";

function toExpenseDTO(doc: {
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

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse<ExpenseDTO[] | ApiError>> {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid property ID." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const userId = await getCurrentUserId();

    const property = await Property.findOne({ _id: id, userId }).lean();
    if (!property) {
      return NextResponse.json(
        { message: "Property not found." },
        { status: 404 },
      );
    }

    const expenses = await Expense.find({ propertyId: id, userId })
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return NextResponse.json(expenses.map(toExpenseDTO));
  } catch (error) {
    console.error("GET /api/properties/[id]/maintenance failed:", error);
    return NextResponse.json(
      { message: "Failed to load maintenance expenses." },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse<ExpenseDTO | ApiError>> {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid property ID." },
        { status: 400 },
      );
    }

    const body = await request.json();
    const {
      description,
      amountCents,
      currency,
      category,
      date,
      reimbursementStatus,
    } = body;

    if (
      !description ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return NextResponse.json(
        { message: "Description is required." },
        { status: 400 },
      );
    }

    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      return NextResponse.json(
        { message: "Amount must be a positive integer in cents." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const userId = await getCurrentUserId();

    const property = await Property.findOne({ _id: id, userId }).lean();
    if (!property) {
      return NextResponse.json(
        { message: "Property not found." },
        { status: 404 },
      );
    }

    const created = await Expense.create({
      propertyId: id,
      userId,
      description: description.trim(),
      amountCents,
      currency: (currency || property.currency || "USD").toUpperCase(),
      category: category || "general",
      date: date ? new Date(date) : new Date(),
      reimbursementStatus: reimbursementStatus || "un-submitted",
    });

    return NextResponse.json(toExpenseDTO(created), { status: 201 });
  } catch (error) {
    console.error("POST /api/properties/[id]/maintenance failed:", error);
    return NextResponse.json(
      { message: "Failed to save maintenance expense." },
      { status: 500 },
    );
  }
}
