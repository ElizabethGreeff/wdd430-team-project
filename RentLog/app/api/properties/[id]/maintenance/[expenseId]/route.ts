import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getApiUserId } from "@/lib/current-user";
import Expense from "@/models/Expense";
import { toExpenseDTO } from "@/lib/expenses";
import type { ApiError, ExpenseDTO } from "@/lib/types";

type RouteContext = {
  params: Promise<{ id: string; expenseId: string }>;
};

export async function PUT(
  request: Request,
  context: RouteContext,
): Promise<NextResponse<ExpenseDTO | ApiError>> {
  try {
    const userId = await getApiUserId();
    if (!userId) {
      return NextResponse.json(
        { message: "Sign in to continue." },
        { status: 401 },
      );
    }

    const { id, expenseId } = await context.params;
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(expenseId)
    ) {
      return NextResponse.json(
        { message: "Invalid ID format." },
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

    await connectToDatabase();

    const expense = await Expense.findOne({
      _id: expenseId,
      propertyId: id,
      userId,
    });

    if (!expense) {
      return NextResponse.json(
        { message: "Expense not found." },
        { status: 404 },
      );
    }

    if (body.reimbursementStatus !== undefined) {
      expense.reimbursementStatus = String(
        body.reimbursementStatus,
      ) as ExpenseDTO["reimbursementStatus"];
    }

    if (body.description !== undefined) {
      if (typeof body.description !== "string" || !body.description.trim()) {
        return NextResponse.json(
          { message: "Description cannot be empty." },
          { status: 400 },
        );
      }
      expense.description = body.description.trim();
    }

    await expense.save();

    return NextResponse.json(toExpenseDTO(expense), { status: 200 });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      const firstMessage =
        Object.values(error.errors)[0]?.message || "Invalid update data.";
      return NextResponse.json({ message: firstMessage }, { status: 400 });
    }
    console.error(
      "PUT /api/properties/[id]/maintenance/[expenseId] failed:",
      error,
    );
    return NextResponse.json(
      { message: "Failed to update maintenance expense." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse<{ message: string } | ApiError>> {
  try {
    const userId = await getApiUserId();
    if (!userId) {
      return NextResponse.json(
        { message: "Sign in to continue." },
        { status: 401 },
      );
    }

    const { id, expenseId } = await context.params;
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(expenseId)
    ) {
      return NextResponse.json(
        { message: "Invalid ID format." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const expense = await Expense.findOne({
      _id: expenseId,
      propertyId: id,
      userId,
    });

    if (!expense) {
      return NextResponse.json(
        { message: "Expense not found." },
        { status: 404 },
      );
    }

    if (
      expense.reimbursementStatus === "approved" ||
      expense.reimbursementStatus === "reimbursed"
    ) {
      return NextResponse.json(
        { message: "Approved or reimbursed expenses cannot be deleted." },
        { status: 409 },
      );
    }

    await Expense.deleteOne({ _id: expenseId, propertyId: id, userId });

    return NextResponse.json(
      { message: "Expense deleted successfully." },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "DELETE /api/properties/[id]/maintenance/[expenseId] failed:",
      error,
    );
    return NextResponse.json(
      { message: "Failed to delete maintenance expense." },
      { status: 500 },
    );
  }
}
