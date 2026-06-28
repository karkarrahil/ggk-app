import mongoose, { Schema, model, models, type InferSchemaType } from "mongoose";

const profileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true },
    contactNumber: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    postcode: { type: String, required: true, trim: true },
    bankBSB: { type: String, required: true, trim: true },
    accountNumber: { type: String, required: true, trim: true },
    abn: { type: String, required: true, trim: true },
    // Company the invoice is billed to (Excel "BILL TO:" line).
    billTo: { type: String, required: true, trim: true },
    // Optional hourly rate used for the dashboard pay estimate (Phase 5/7).
    hourlyRate: { type: Number, default: null },
  },
  { timestamps: true }
);

export type ProfileDoc = InferSchemaType<typeof profileSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Profile = models.Profile || model("Profile", profileSchema);
export default Profile;
