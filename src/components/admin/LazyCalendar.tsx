"use client";

import dynamic from "next/dynamic";
import type { DayPickerProps } from "react-day-picker";

/**
 * The admin's Calendar, downloaded when it is first opened: it always sits in a closed popover, so the
 * page does not wait for the date library. The placeholder has the size of a five-week month.
 */
export const LazyCalendar = dynamic<DayPickerProps>(() => import("./Calendar").then((module) => module.Calendar), {
  ssr: false,
  loading: () => <div className="h-73 w-74 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />,
});
