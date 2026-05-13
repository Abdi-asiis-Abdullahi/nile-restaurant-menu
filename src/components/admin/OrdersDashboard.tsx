import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Check,
  X,
  Utensils,
  RotateCcw,
  Trash2,
  Printer,
  CreditCard,
  ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOrders, Order } from "@/hooks/useOrders";
import { playNotificationSound } from "@/lib/sound";
import { toast } from "sonner";
import Receipt from "./Receipt";

const StatusBadge = ({ s }: { s: Order["status"] }) => {
  const map: Record<Order["status"], string> = {
    pending: "bg-amber-500/15 text-amber-500 border-amber-500/40",
    accepted: "bg-blue-500/15 text-blue-400 border-blue-500/40",
    served: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
    canceled: "bg-destructive/15 text-destructive border-destructive/40",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${map[s]}`}>{s}</span>
  );
};

const PayBadge = ({ s }: { s: Order["payment_status"] }) => {
  const map: Record<Order["payment_status"], string> = {
    pending: "bg-amber-500/10 text-amber-500",
    accepted: "bg-emerald-500/15 text-emerald-400",
    rejected: "bg-destructive/15 text-destructive",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${map[s]}`}>Pay: {s}</span>
  );
};

const OrderCard = ({
  order,
  onAccept,
  onCancel,
  onServed,
  onAcceptPay,
  onRejectPay,
  onTrash,
  onRestore,
  onPrint,
  onViewReceipt,
}: {
  order: Order;
  onAccept?: () => void;
  onCancel?: () => void;
  onServed?: () => void;
  onAcceptPay?: () => void;
  onRejectPay?: () => void;
  onTrash?: () => void;
  onRestore?: () => void;
  onPrint?: () => void;
  onViewReceipt?: () => void;
}) => (
  <Card id={`order-${order.id}`} className="border-border/60 scroll-mt-20">
    <CardContent className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{order.customer_name}</p>
          <p className="text-xs text-muted-foreground">Table {order.table_number} · #{order.id.slice(0, 6)}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge s={order.status} />
          <PayBadge s={order.payment_status} />
        </div>
      </div>

      <div className="space-y-2">
        {order.items.map((it) => (
          <div key={it.id} className="flex gap-2 items-center">
            <img src={it.image} alt={it.name} className="h-10 w-10 rounded object-cover" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{it.name}</p>
              <p className="text-xs text-muted-foreground">${it.price.toFixed(2)} × {it.qty}</p>
            </div>
            <p className="text-sm font-semibold text-primary">${(it.price * it.qty).toFixed(2)}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-border/40 pt-2">
        <span className="text-xs text-muted-foreground">{order.payment_method ?? "—"}</span>
        <span className="font-bold text-primary">${Number(order.total).toFixed(2)}</span>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        {onViewReceipt && order.payment_receipt_url && (
          <Button size="sm" variant="outline" onClick={onViewReceipt}>
            <ImageIcon className="h-3.5 w-3.5" /> Receipt
          </Button>
        )}
        {onAcceptPay && order.payment_status === "pending" && (
          <>
            <Button size="sm" variant="outline" className="text-emerald-500 border-emerald-500/40" onClick={onAcceptPay}>
              <CreditCard className="h-3.5 w-3.5" /> Accept Pay
            </Button>
            <Button size="sm" variant="outline" className="text-destructive border-destructive/40" onClick={onRejectPay}>
              <X className="h-3.5 w-3.5" /> Reject Pay
            </Button>
          </>
        )}
        {onAccept && order.status === "pending" && (
          <Button size="sm" className="gradient-gold text-primary-foreground" onClick={onAccept}>
            <Check className="h-3.5 w-3.5" /> Accept
          </Button>
        )}
        {onServed && (order.status === "accepted" || order.status === "pending") && (
          <Button size="sm" variant="outline" onClick={onServed}>
            <Utensils className="h-3.5 w-3.5" /> Served
          </Button>
        )}
        {onCancel && order.status !== "canceled" && order.status !== "served" && (
          <Button size="sm" variant="outline" className="text-destructive border-destructive/40" onClick={onCancel}>
            <X className="h-3.5 w-3.5" /> Cancel
          </Button>
        )}
        {onPrint && (
          <Button size="sm" variant="ghost" onClick={onPrint}>
            <Printer className="h-3.5 w-3.5" /> Print
          </Button>
        )}
        {onTrash && (
          <Button size="sm" variant="ghost" className="text-destructive ml-auto" onClick={onTrash}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
        {onRestore && (
          <Button size="sm" variant="outline" onClick={onRestore}>
            <RotateCcw className="h-3.5 w-3.5" /> Restore
          </Button>
        )}
      </div>
    </CardContent>
  </Card>
);

interface NotifProps {
  orders: Order[];
  onJump: (id: string) => void;
}

export const NotificationBell = ({ orders, onJump }: NotifProps) => {
  const pending = useMemo(() => orders.filter((o) => !o.trashed && o.status === "pending"), [orders]);
  const seenRef = useRef<Set<string> | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (seenRef.current === null) {
      seenRef.current = new Set(pending.map((o) => o.id));
      return;
    }
    const fresh = pending.filter((o) => !seenRef.current!.has(o.id));
    if (fresh.length > 0) {
      fresh.forEach((o) => seenRef.current!.add(o.id));
      playNotificationSound();
      toast.success(`${fresh.length} new order${fresh.length > 1 ? "s" : ""} arrived`);
    }
  }, [pending]);

  const count = pending.length;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="relative">
          <Bell className="h-4 w-4" />
          {count > 0 && (
            <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full gradient-gold text-primary-foreground text-[10px] font-bold flex items-center justify-center animate-pulse-gold">
              {count}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {pending.length === 0 ? (
          <p className="text-xs text-center text-muted-foreground py-4">No new orders</p>
        ) : (
          pending.slice(0, 8).map((o) => (
            <DropdownMenuItem
              key={o.id}
              onClick={() => {
                onJump(o.id);
                setOpen(false);
              }}
              className="flex flex-col items-start gap-0.5"
            >
              <span className="text-sm font-medium">
                {o.customer_name} · Table {o.table_number}
              </span>
              <span className="text-xs text-muted-foreground">
                {o.items.length} item(s) · ${Number(o.total).toFixed(2)}
              </span>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const OrdersDashboard = () => {
  const { orders, updateStatus, updatePayment, trash, restore } = useOrders();
  const [receiptView, setReceiptView] = useState<string | null>(null);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);

  const active = orders.filter((o) => !o.trashed);
  const trashed = orders.filter((o) => o.trashed);

  const jump = (id: string) => {
    const el = document.getElementById(`order-${id}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handlePrint = (o: Order) => {
    setPrintOrder(o);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintOrder(null), 500);
    }, 100);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Orders</h2>
          <p className="text-sm text-muted-foreground">{active.length} active · {trashed.length} archived</p>
        </div>
        <NotificationBell orders={orders} onJump={jump} />
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="trash">Trash ({trashed.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="mt-4">
          {active.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">No orders yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {active.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  onAccept={() => {
                    updateStatus(o.id, "accepted");
                    toast.success("Order accepted");
                  }}
                  onCancel={() => {
                    updateStatus(o.id, "canceled");
                    toast.info("Order canceled");
                  }}
                  onServed={() => {
                    updateStatus(o.id, "served");
                    toast.success("Marked as served");
                  }}
                  onAcceptPay={() => {
                    updatePayment(o.id, "accepted");
                    toast.success("Payment accepted");
                  }}
                  onRejectPay={() => {
                    updatePayment(o.id, "rejected");
                    toast.error("Payment rejected — customer will be notified");
                  }}
                  onTrash={() => {
                    trash(o.id);
                    toast.success("Moved to trash");
                  }}
                  onPrint={() => handlePrint(o)}
                  onViewReceipt={() => setReceiptView(o.payment_receipt_url)}
                />
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="trash" className="mt-4">
          {trashed.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">Trash is empty.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {trashed.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  onRestore={() => {
                    restore(o.id);
                    toast.success("Order restored");
                  }}
                  onPrint={() => handlePrint(o)}
                  onViewReceipt={() => setReceiptView(o.payment_receipt_url)}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!receiptView} onOpenChange={(o) => !o && setReceiptView(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Payment Receipt</DialogTitle>
          </DialogHeader>
          {receiptView && <img src={receiptView} alt="receipt" className="w-full rounded" />}
        </DialogContent>
      </Dialog>

      {printOrder && <Receipt order={printOrder} />}
    </div>
  );
};

export default OrdersDashboard;
