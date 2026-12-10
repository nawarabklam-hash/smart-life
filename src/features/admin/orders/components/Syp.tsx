import { adminT } from "@/features/admin/i18n";
import { formatSyp } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Left-to-right isolate (LRI ... PDI), so a minus sign stays before its number inside Arabic text. */
const ltr = (text: string) => `\u2066${text}\u2069`;

/**
 * An order amount in new Syrian pounds, from the order's saved rate (FX1): "15,530 ل.س".
 * Renders nothing when the order has no pounds (placed before the first rate), so the dollar amount
 * stands alone. Not wrapped in dir="ltr", so it reads in Arabic order. Server component.
 */
export function Syp({
  value,
  negative,
  className,
}: {
  value: string | null | undefined;
  negative?: boolean;
  className?: string;
}) {
  const amount = formatSyp(value);
  if (!amount) return null;
  const t = adminT("Orders");
  return <bdi className={cn("tabular-nums", className)}>{t("syp", { amount: negative ? ltr(`-${amount}`) : amount })}</bdi>;
}
