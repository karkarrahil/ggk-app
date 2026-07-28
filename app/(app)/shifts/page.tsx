import { ShiftManager } from "@/components/shifts/shift-manager";
import { getCurrentPayPeriod } from "@/lib/payPeriod";

export default function ShiftsPage() {
  return <ShiftManager currentIndex={getCurrentPayPeriod().index} />;
}
