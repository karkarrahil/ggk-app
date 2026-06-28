import { dbConnect } from "@/lib/db";
import PayPeriod from "@/models/PayPeriod";
import { getPayPeriodForDate, getPayPeriodByIndex } from "@/lib/payPeriod";
import type { PayPeriodInfo } from "@/lib/payPeriod";

/**
 * Find or create the PayPeriod document for a user covering the given date.
 * Returns the Mongo _id plus the computed period info.
 */
export async function ensurePayPeriod(userId: string, dateStr: string) {
  await dbConnect();
  const info = getPayPeriodForDate(dateStr);
  const startDate = new Date(info.startDate);

  const doc = await PayPeriod.findOneAndUpdate(
    { userId, startDate },
    {
      $setOnInsert: {
        userId,
        startDate,
        endDate: new Date(info.endDate),
        invoiceNo: info.invoiceNo,
        status: "open",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return { id: doc._id.toString(), info };
}

export async function getPayPeriodDocByIndex(userId: string, index: number) {
  await dbConnect();
  const info = getPayPeriodByIndex(index);
  const startDate = new Date(info.startDate);
  const doc = await PayPeriod.findOne({ userId, startDate });
  return { doc, info: info as PayPeriodInfo };
}
