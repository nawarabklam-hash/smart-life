/**
 * Store days are Damascus days (SRS §6.2, §5.3): the API stores UTC, the admin enters and reads
 * dates in Asia/Damascus. The offset is asked from Intl for each date, never written by hand,
 * so a future change of Syria's clock rules is picked up by the runtime's time-zone data.
 */
const TIME_ZONE = "Asia/Damascus";

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const offsetFormat = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, timeZoneName: "longOffset" });

/** "2026-12-10T21:30:00Z" -> "2026-12-11": the Damascus calendar day of a moment. */
export function damascusDay(iso: string): string {
  return dayFormat.format(new Date(iso));
}

/** Damascus's UTC offset around a given day and time, as "+03:00". */
function damascusOffset(day: string, time: string): string {
  const name = offsetFormat.formatToParts(new Date(`${day}T${time}Z`)).find((part) => part.type === "timeZoneName")?.value;
  return !name || name === "GMT" ? "+00:00" : name.slice(3);
}

/** A Damascus day and time as ISO 8601 with its offset: ("2026-12-10", "00:00:00") -> "2026-12-10T00:00:00+03:00". */
export function damascusMoment(day: string, time: "00:00:00" | "23:59:59"): string {
  return `${day}T${time}${damascusOffset(day, time)}`;
}

/**
 * A calendar day moved by days or months: ("2026-12-10", { days: 7 }) -> "2026-12-17". Plain
 * calendar arithmetic on `Y-m-d` (no time zone involved). A month past a short month's end lands
 * on its last day ("2026-01-31" + 1 month -> "2026-02-28").
 */
export function shiftDay(day: string, by: { days?: number; months?: number }): string {
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  const targetMonth = month - 1 + (by.months ?? 0);
  const lastDay = new Date(Date.UTC(year, targetMonth + 1, 0)).getUTCDate();
  const moved = new Date(Date.UTC(year, targetMonth, Math.min(date, lastDay) + (by.days ?? 0)));
  return moved.toISOString().slice(0, 10);
}
