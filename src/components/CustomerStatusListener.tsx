import { useEffect, useRef } from "react";
import { useCustomerOrders } from "@/hooks/useOrders";
import { getCustomerSession } from "@/lib/session";
import { toast } from "sonner";

// Watches the current customer's orders and shows live status toasts.
const CustomerStatusListener = () => {
  const sessionId = getCustomerSession();
  const orders = useCustomerOrders(sessionId);
  const seen = useRef<Map<string, string>>(new Map()); // orderId -> "status:payment_status"

  useEffect(() => {
    orders.forEach((o) => {
      const key = `${o.status}:${o.payment_status}`;
      const prev = seen.current.get(o.id);
      if (prev === key) return;

      // Skip first observation per order to avoid replay-on-load spam
      if (prev !== undefined) {
        if (o.payment_status === "rejected") toast.error("Payment not verified. Please confirm payment.");
        else if (o.payment_status === "accepted" && o.status === "pending")
          toast.success("Payment accepted. Preparing your order...");
        else if (o.status === "accepted") toast.success("Your order has been accepted.");
        else if (o.status === "canceled") toast.error("Your order has been canceled.");
        else if (o.status === "served") toast.success("Your order has been served. Enjoy!");
      }
      seen.current.set(o.id, key);
    });
  }, [orders]);

  return null;
};

export default CustomerStatusListener;
