"use client";

/** Indeterminate top progress bar — visible whenever any React Query fetch is in flight. */
import { useIsFetching } from "@tanstack/react-query";

export function TopLoader() {
  const fetching = useIsFetching();
  if (!fetching) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[110] h-[2px] overflow-hidden" aria-hidden="true">
      <div className="top-loader-bar h-full w-1/4 rounded-full bg-brand" />
    </div>
  );
}
