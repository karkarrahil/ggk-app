/** Compact GGK lockup shown above the auth form on small screens only. */
export function AuthMobileLockup() {
  return (
    <div className="mb-7 flex items-center gap-2.5 lg:hidden">
      <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-ggk-blue text-xs font-extrabold text-white">
        GGK
      </div>
      <div className="text-sm font-bold text-ggk-ink">GGK Facility Services</div>
    </div>
  );
}
