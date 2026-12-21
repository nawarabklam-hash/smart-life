import { Banknote, Smartphone } from "lucide-react";
import { useTranslations } from "next-intl";
import type { PaymentMethod } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** "Sham Cash" or "Cash on delivery" with a small icon (owner's orders spec: on the order card). */
export function PaymentMethodLabel({ method, className }: { method: PaymentMethod; className?: string }) {
  const t = useTranslations("Orders.payment");
  const Icon = method === "shamcash" ? Smartphone : Banknote;
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Icon className="size-4 shrink-0" aria-hidden />
      {t(method)}
    </span>
  );
}
