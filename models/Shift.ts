import mongoose, { Schema, model, models, type InferSchemaType } from "mongoose";

const shiftSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // ISO date string (yyyy-mm-dd) for the day the shift was worked.
    date: { type: String, required: true },
    // "HH:MM" 24-hour clock.
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    // Calculated from start/end (handles overnight); stored for query speed.
    totalHours: { type: Number, required: true },
    description: { type: String, default: "" },
    payPeriodId: {
      type: Schema.Types.ObjectId,
      ref: "PayPeriod",
      index: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export type ShiftDoc = InferSchemaType<typeof shiftSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Shift = models.Shift || model("Shift", shiftSchema);
export default Shift;
