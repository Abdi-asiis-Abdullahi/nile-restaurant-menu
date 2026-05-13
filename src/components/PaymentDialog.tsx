import { useRef, useState, ChangeEvent } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Smartphone, Wallet, Banknote, Upload, Check, Loader2 } from "lucide-react";
import { CartItem } from "@/hooks/useCart";
import { supabase } from "@/integrations/supabase/client";
import { getCustomerSession, PAYMENT_RECIPIENT } from "@/lib/session";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  total: number;
  customer: { name: string; table: string };
  onPlaced: () => void;
}

const METHODS = [
  { id: "EVC Plus", label: "EVC Plus", icon: Smartphone },
  { id: "E-Dahab", label: "E-Dahab", icon: Wallet },
  { id: "Agent Payment", label: "Agent Payment", icon: Banknote },
];

const PaymentDialog = ({ open, onOpenChange, items, total, customer, onPlaced }: Props) => {
  const [method, setMethod] = useState<string>("EVC Plus");
  const [receipt, setReceipt] = useState<{ file: File; preview: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be smaller than 5MB");
    const reader = new FileReader();
    reader.onload = () => setReceipt({ file, preview: reader.result as string });
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!customer.name.trim() || !customer.table.trim()) return toast.error("Enter your name and table number");
    if (!receipt) return toast.error("Please upload your payment receipt");
    if (items.length === 0) return toast.error("Cart is empty");
    setSubmitting(true);
    try {
      const path = `${Date.now()}-${receipt.file.name}`;
      const { error: upErr } = await supabase.storage.from("receipts").upload(path, receipt.file, {
        contentType: receipt.file.type,
      });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("receipts").getPublicUrl(path);

      const { error } = await supabase.from("orders").insert({
        customer_name: customer.name,
        table_number: customer.table,
        items: items.map((i) => ({ id: i.id, name: i.name, image: i.image, price: i.price, qty: i.qty })),
        total,
        status: "pending",
        payment_method: method,
        payment_receipt_url: pub.publicUrl,
        payment_status: "pending",
        customer_session: getCustomerSession(),
      });
      if (error) throw error;

      toast.success("Order placed! Awaiting payment verification.");
      setReceipt(null);
      onOpenChange(false);
      onPlaced();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to place order";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            Pay <span className="text-gradient-gold">${total.toFixed(2)}</span>
          </DialogTitle>
          <DialogDescription>
            Send your payment to <span className="font-bold text-primary">{PAYMENT_RECIPIENT}</span> and upload the receipt.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="mb-2 block">Payment method</Label>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`p-3 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-smooth ${
                      active
                        ? "border-primary bg-primary/10 text-primary shadow-gold"
                        : "border-border/60 hover:border-primary/40"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
            <p className="text-muted-foreground">Send to number</p>
            <p className="text-lg font-bold text-primary tracking-wider">{PAYMENT_RECIPIENT}</p>
          </div>

          <div>
            <Label className="mb-2 block">Upload payment receipt</Label>
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-border rounded-xl p-4 text-center cursor-pointer hover:border-primary/50 transition-smooth"
            >
              {receipt ? (
                <img src={receipt.preview} alt="receipt" className="mx-auto max-h-40 rounded" />
              ) : (
                <div className="py-4 text-muted-foreground">
                  <Upload className="h-7 w-7 mx-auto mb-1.5" />
                  <p className="text-sm">Tap to upload screenshot</p>
                </div>
              )}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
            </div>
          </div>

          <Button
            onClick={handleSubmit}
            disabled={submitting}
            size="lg"
            className="w-full gradient-gold text-primary-foreground font-semibold"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {submitting ? "Submitting..." : "Submit Payment & Place Order"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentDialog;
