import mongoose, { Schema, model, models, type InferSchemaType } from "mongoose";

/**
 * Backs lib/rateLimit.ts. Mongo (not in-memory) because this app runs as
 * stateless Vercel serverless functions — an in-process counter would reset
 * on every cold start and wouldn't be shared across concurrent instances.
 */
const rateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  // TTL index: Mongo deletes the doc once resetAt is in the past, so
  // expired windows clean themselves up with no separate cron job.
  resetAt: { type: Date, required: true, index: { expires: 0 } },
});

export type RateLimitDoc = InferSchemaType<typeof rateLimitSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const RateLimit = models.RateLimit || model("RateLimit", rateLimitSchema);
export default RateLimit;
