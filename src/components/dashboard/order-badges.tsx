import { CircleCheck, Clock, CreditCard, Smartphone, Truck, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABEL } from "@/lib/constants";
import type { Order, OrderStatus } from "@/lib/types";

/** Green "Stripe" (auto-verified) or amber "Swish (Ref: UF-9274)". */
export function PaymentMethodBadge({ order }: { order: Pick<Order, "paymentMethod" | "swishReference"> }) {
  if (order.paymentMethod === "stripe") {
    return (
      <Badge variant="emerald" title="Kort/Klarna – betalningen verifieras automatiskt av Stripe">
        <CreditCard /> Stripe
      </Badge>
    );
  }
  return (
    <Badge variant="amber" title="Swish – bekräfta manuellt när pengarna kommit in">
      <Smartphone /> Swish (Ref: {order.swishReference})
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

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { variant, icon: Icon } = STATUS_STYLE[status];
  return (
    <Badge variant={variant}>
      <Icon /> {ORDER_STATUS_LABEL[status]}
    </Badge>
  );
}
