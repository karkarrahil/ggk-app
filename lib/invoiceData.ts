import { dbConnect } from "@/lib/db";
import Profile from "@/models/Profile";
import Shift from "@/models/Shift";
import { getPayPeriodByIndex, getCurrentPayPeriod, type PayPeriodInfo } from "@/lib/payPeriod";
import type { ProfileInput } from "@/types";

export interface InvoiceData {
  profile: ProfileInput;
  period: PayPeriodInfo;
  shifts: {
    date: string;
    startTime: string;
    endTime: string;
    totalHours: number;
    description: string;
  }[];
}

/** Gather everything needed to render/export an invoice for a period index. */
export async function getInvoiceData(
  userId: string,
  index?: number
): Promise<{ data: InvoiceData | null; error?: string }> {
  await dbConnect();

  const profileDoc = await Profile.findOne({ userId }).lean<ProfileInput>();
  if (!profileDoc) {
    return { data: null, error: "Complete your profile before generating an invoice." };
  }

  const period =
    index !== undefined && !Number.isNaN(index)
      ? getPayPeriodByIndex(index)
      : getCurrentPayPeriod();

  const shifts = await Shift.find({
    userId,
    date: { $gte: period.startDate, $lte: period.endDate },
  })
    .sort({ date: 1, startTime: 1 })
    .lean<InvoiceData["shifts"]>();

  return {
    data: {
      profile: {
        fullName: profileDoc.fullName,
        contactNumber: profileDoc.contactNumber,
        address: profileDoc.address,
        postcode: profileDoc.postcode,
        bankBSB: profileDoc.bankBSB,
        accountNumber: profileDoc.accountNumber,
        abn: profileDoc.abn,
        billTo: profileDoc.billTo,
        hourlyRate: profileDoc.hourlyRate ?? null,
      },
      period,
      shifts: shifts.map((s) => ({
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        totalHours: s.totalHours,
        description: s.description ?? "",
      })),
    },
  };
}
