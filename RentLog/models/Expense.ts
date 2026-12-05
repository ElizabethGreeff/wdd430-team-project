import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const expenseSchema = new Schema(
  {
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    category: {
      type: String,
      enum: [
        "plumbing",
        "electrical",
        "HVAC",
        "appliances",
        "landscaping",
        "roofing",
        "flooring",
        "painting",
        "general",
      ],
      default: "general",
      required: true,
    },
    amountCents: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "amountCents must be a positive integer",
      },
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: "USD",
    },
    receiptUrls: {
      type: [String],
      default: [],
    },
    reimbursementStatus: {
      type: String,
      enum: ["un-submitted", "submitted", "rejected", "approved", "reimbursed"],
      default: "un-submitted",
      required: true,
    },
  },
  { timestamps: true },
);

export type ExpenseDocument = InferSchemaType<typeof expenseSchema> & {
  _id: mongoose.Types.ObjectId;
};

const Expense: Model<ExpenseDocument> =
  mongoose.models.Expense ||
  mongoose.model<ExpenseDocument>("Expense", expenseSchema);

export default Expense;
