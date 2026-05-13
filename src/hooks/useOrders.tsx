import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type OrderItem = {
  id: string;
  name: string;
  image: string;
  price: number;
  qty: number;
};

export type OrderStatus = "pending" | "accepted" | "served" | "canceled";
export type PaymentStatus = "pending" | "accepted" | "rejected";

export type Order = {
  id: string;
  customer_name: string;
  table_number: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  payment_method: string | null;
  payment_receipt_url: string | null;
  payment_status: PaymentStatus;
  trashed: boolean;
  customer_session: string | null;
  created_at: string;
  updated_at: string;
};

export const useOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setOrders(data as unknown as Order[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const channel = supabase
      .channel("orders-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => refresh()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [refresh]);

  const updateStatus = useCallback(async (id: string, status: OrderStatus) => {
    await supabase.from("orders").update({ status }).eq("id", id);
  }, []);

  const updatePayment = useCallback(async (id: string, payment_status: PaymentStatus) => {
    await supabase.from("orders").update({ payment_status }).eq("id", id);
  }, []);

  const trash = useCallback(async (id: string) => {
    await supabase.from("orders").update({ trashed: true }).eq("id", id);
  }, []);

  const restore = useCallback(async (id: string) => {
    await supabase.from("orders").update({ trashed: false }).eq("id", id);
  }, []);

  return { orders, loading, refresh, updateStatus, updatePayment, trash, restore };
};

// Subscribe to a single customer's orders by session id (live status)
export const useCustomerOrders = (sessionId: string | null) => {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!sessionId) return;
    let mounted = true;
    const load = async () => {
      const { data } = await supabase
        .from("orders")
        .select("*")
        .eq("customer_session", sessionId)
        .order("created_at", { ascending: false });
      if (mounted && data) setOrders(data as unknown as Order[]);
    };
    load();
    const channel = supabase
      .channel(`orders-customer-${sessionId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `customer_session=eq.${sessionId}` },
        () => load()
      )
      .subscribe();
    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  return orders;
};
