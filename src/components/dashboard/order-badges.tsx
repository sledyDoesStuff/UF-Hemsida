import { getT } from "@/lib/i18n/server";
import { CircleCheck, Clock, CreditCard, Smartphone, Truck, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABEL } from "@/lib/constants";
import type { Order, OrderStatus } from "@/lib/types";

/** Green "Stripe" (auto-verified) or amber "Swish (Ref: UF-9274)". */
export async function PaymentMethodBadge({ order }: { order: Pick<Order, "paymentMethod" | "swishReference"> }) {
  const t = await getT();
  if (order.paymentMethod === "stripe") {
    return (
      <Badge variant="emerald" title={t("Kort/Klarna – betalningen verifieras automatiskt av Stripe")}>
        <CreditCard /> Stripe
      </Badge>
    );
  }
  return (
    <Badge variant="amber" title={t("Swish – bekräfta manuellt när pengarna kommit in")}>
      <Smartphone /> {t("Swish (Ref: {ref})", { ref: order.swishReference ?? "" })}
    </Badge>
  );
}

const STATUS_STYLE: Record<OrderStatus, { variant: "amber" | "emerald" | "navy" | "muted" | "outline"; icon: typeof Clock }> = {
  pending: { variant: "outline", icon: Clock },
  pending_swish: { variant: "amber", icon: Clock },
  paid: { variant: "emerald", icon: CircleCheck },
  shipped: { variant: "navy", icon: Truck },
  cancelled: { variant: "muted", icon: XCircle },
};

export async function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const t = await getT();
  const { variant, icon: Icon } = STATUS_STYLE[status];
  return (
    <Badge variant={variant}>
      <Icon /> {t(ORDER_STATUS_LABEL[status])}
    </Badge>
  );
}
