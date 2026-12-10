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
