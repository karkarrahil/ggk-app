export interface ProfileInput {
  fullName: string;
  contactNumber: string;
  address: string;
  postcode: string;
  bankBSB: string;
  accountNumber: string;
  abn: string;
  billTo: string;
  hourlyRate?: number | null;
}

export interface ShiftInput {
  date: string; // yyyy-mm-dd
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  description?: string;
}

export interface Shift extends ShiftInput {
  _id: string;
  totalHours: number;
  payPeriodId?: string;
  createdAt?: string;
}

export type PayPeriodStatus = "open" | "submitted";
