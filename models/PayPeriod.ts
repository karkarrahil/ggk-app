import mongoose, { Schema, model, models, type InferSchemaType } from "mongoose";

const payPeriodSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    invoiceNo: { type: Number, required: true },
    status: {
      type: String,
      enum: ["open", "submitted"],
      default: "open",
    },
  },
  { timestamps: true }
);

// One pay period per user per start date.
payPeriodSchema.index({ userId: 1, startDate: 1 }, { unique: true });

export type PayPeriodDoc = InferSchemaType<typeof payPeriodSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const PayPeriod =
  models.PayPeriod || model("PayPeriod", payPeriodSchema);
export default PayPeriod;
