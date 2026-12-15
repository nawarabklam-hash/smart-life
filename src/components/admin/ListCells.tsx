import { formatCount, formatPrice } from "@/lib/format";
import type { Money } from "@/lib/api/types";

/** A missing value or a zero shows as a quiet dash (owner's choice). */
export function NoneCell() {
  return <span className="text-empty-value">—</span>;
}

/** A count (orders), a dash at zero. */
export function CountCell({ count }: { count: number }) {
  if (count === 0) return <NoneCell />;
  return <span className="tabular-nums">{formatCount(count)}</span>;
}

/** An amount as sent by the server (purchases), bold, a dash at zero. Never computed here. */
export function MoneyCell({ value }: { value: Money }) {
  if (Number(value) === 0) return <NoneCell />;
  return (
    <span dir="ltr" className="font-latin font-semibold tabular-nums">
      {formatPrice(value)}
    </span>
  );
}
