import { CalendarClock } from "lucide-react";

export function ComingSoon({ module, day }: { module: string; day: string }) {
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft">
        <CalendarClock className="h-5 w-5 text-brand" aria-hidden="true" />
      </span>
      <h1 className="text-lg font-semibold text-text">{module}</h1>
      <p className="max-w-sm text-body leading-relaxed text-text-2">
        This module is scheduled for {day} of the build plan. The semantic layer behind it is already live — try its
        KPIs on Plant Pulse.
      </p>
    </div>
  );
}
