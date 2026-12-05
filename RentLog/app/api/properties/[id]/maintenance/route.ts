import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getApiUserId } from "@/lib/current-user";
import { toExpenseDTO } from "@/lib/expenses";
import Property from "@/models/Property";
import Expense from "@/models/Expense";
import type { ApiError, ExpenseDTO } from "@/lib/types";

const VALID_CATEGORIES: ExpenseDTO["category"][] = [
  "plumbing",
  "electrical",
  "HVAC",
  "appliances",
  "landscaping",
  "roofing",
  "flooring",
  "painting",
  "general",
];

const VALID_STATUSES: ExpenseDTO["reimbursementStatus"][] = [
  "un-submitted",
  "submitted",
  "rejected",
  "approved",
  "reimbursed",
];

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<
  NextResponse<
    | { propertyName: string; propertyCurrency: string; expenses: ExpenseDTO[] }
    | ApiError
  >
> {
  try {
    const userId = await getApiUserId();
    if (!userId) {
      return NextResponse.json(
        { message: "Sign in to continue." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid property ID." },
        { status: 400 },
      );
    }

    await connectToDatabase();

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

    return NextResponse.json({
      propertyName: property.name,
      propertyCurrency: property.currency || "USD",
      expenses: expenses.map(toExpenseDTO),
    });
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
    const userId = await getApiUserId();
    if (!userId) {
      return NextResponse.json(
        { message: "Sign in to continue." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { message: "Invalid property ID." },
        { status: 400 },
      );
    }

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid JSON request body." },
        { status: 400 },
      );
    }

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

    if (
      typeof amountCents !== "number" ||
      !Number.isInteger(amountCents) ||
      amountCents <= 0
    ) {
      return NextResponse.json(
        { message: "Amount must be a positive integer in cents." },
        { status: 400 },
      );
    }

    if (date !== undefined && Number.isNaN(new Date(String(date)).getTime())) {
      return NextResponse.json(
        { message: "Invalid expense date." },
        { status: 400 },
      );
    }

    const resolvedCategory = (
      category ? String(category) : "general"
    ) as ExpenseDTO["category"];
    if (!VALID_CATEGORIES.includes(resolvedCategory)) {
      return NextResponse.json(
        { message: `Category must be one of: ${VALID_CATEGORIES.join(", ")}.` },
        { status: 400 },
      );
    }

    const resolvedStatus = (
      reimbursementStatus ? String(reimbursementStatus) : "un-submitted"
    ) as ExpenseDTO["reimbursementStatus"];
    if (!VALID_STATUSES.includes(resolvedStatus)) {
      return NextResponse.json(
        { message: `Status must be one of: ${VALID_STATUSES.join(", ")}.` },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const property = await Property.findOne({ _id: id, userId }).lean();
    if (!property) {
      return NextResponse.json(
        { message: "Property not found." },
        { status: 404 },
      );
    }

    const resolvedCurrency = String(currency || property.currency || "USD")
      .trim()
      .toUpperCase();
    if (!/^[A-Z]{3}$/.test(resolvedCurrency)) {
      return NextResponse.json(
        { message: "Currency must be a valid 3-letter ISO code (e.g. USD)." },
        { status: 400 },
      );
    }

    const created = await Expense.create({
      propertyId: id,
      userId,
      description: description.trim(),
      amountCents,
      currency: resolvedCurrency,
      category: resolvedCategory,
      date: date ? new Date(String(date)) : new Date(),
      reimbursementStatus: resolvedStatus,
    });

    return NextResponse.json(toExpenseDTO(created), { status: 201 });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      const firstMessage =
        Object.values(error.errors)[0]?.message || "Invalid expense data.";
      return NextResponse.json({ message: firstMessage }, { status: 400 });
    }
    if (error instanceof mongoose.Error.CastError) {
      return NextResponse.json(
        { message: "Invalid data format." },
        { status: 400 },
      );
    }
    console.error("POST /api/properties/[id]/maintenance failed:", error);
    return NextResponse.json(
      { message: "Failed to save maintenance expense." },
      { status: 500 },
    );
  }
}
