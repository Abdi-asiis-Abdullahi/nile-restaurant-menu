import { useRef, useState, ChangeEvent, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquareWarning, Send, Upload, Clock, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getCustomerSession, COMPLAINT_WHATSAPP } from "@/lib/session";
import { toast } from "sonner";

const ComplaintSection = () => {
  const [name, setName] = useState("");
  const [food, setFood] = useState("");
  const [table, setTable] = useState("");
  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPrev, setPhotoPrev] = useState<string>("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptPrev, setReceiptPrev] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [quickSending, setQuickSending] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLInputElement>(null);

  const handlePhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhoto(f);
    const r = new FileReader();
    r.onload = () => setPhotoPrev(r.result as string);
    r.readAsDataURL(f);
  };
  const handleReceipt = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setReceipt(f);
    const r = new FileReader();
    r.onload = () => setReceiptPrev(r.result as string);
    r.readAsDataURL(f);
  };

  const upload = async (file: File) => {
    const path = `complaints/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("receipts").upload(path, file, { contentType: file.type });
    if (error) throw error;
    return supabase.storage.from("receipts").getPublicUrl(path).data.publicUrl;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return toast.error("Name and message are required");
    setSending(true);
    try {
      const image_url = photo ? await upload(photo) : null;
      const receipt_url = receipt ? await upload(receipt) : null;

      await supabase.from("complaints").insert({
        customer_name: name,
        food_name: food,
        table_number: table,
        message,
        image_url,
        receipt_url,
        kind: "general",
      });

      const wa =
        `*Complaint - Nile Restaurant*\n` +
        `Name: ${name}\n` +
        (food ? `Food: ${food}\n` : "") +
        (table ? `Table: ${table}\n` : "") +
        `Message: ${message}\n` +
        (image_url ? `Photo: ${image_url}\n` : "") +
        (receipt_url ? `Receipt: ${receipt_url}` : "");
      window.open(`https://wa.me/${COMPLAINT_WHATSAPP}?text=${encodeURIComponent(wa)}`, "_blank");

      toast.success("Complaint sent");
      setName("");
      setFood("");
      setTable("");
      setMessage("");
      setPhoto(null);
      setPhotoPrev("");
      setReceipt(null);
      setReceiptPrev("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  const quickComplaint = async () => {
    if (!name.trim() || !table.trim()) return toast.error("Enter your name and table number first");
    setQuickSending(true);
    try {
      await supabase.from("complaints").insert({
        customer_name: name,
        table_number: table,
        message: "My order has not arrived yet",
        kind: "not_arrived",
      });
      toast.success("Admin has been notified instantly");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setQuickSending(false);
    }
  };

  return (
    <section id="support" className="py-16 bg-gradient-to-b from-background to-secondary/20">
      <div className="container max-w-3xl">
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 rounded-full bg-primary/10 items-center justify-center mb-3">
            <MessageSquareWarning className="h-6 w-6 text-primary" />
          </div>
          <h2 className="text-3xl font-bold" style={{ fontFamily: "Playfair Display, serif" }}>
            Need <span className="text-gradient-gold">Help?</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-2">
            Send a complaint or let us know if your order is late.
          </p>
        </div>

        <Card className="border-primary/20 mb-4">
          <CardContent className="p-5">
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="w-full border-amber-500/40 text-amber-500 hover:bg-amber-500 hover:text-white"
              onClick={quickComplaint}
              disabled={quickSending}
            >
              {quickSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clock className="h-4 w-4" />}
              My order has not arrived yet
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-5">
            <form onSubmit={submit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="c-name">Your name</Label>
                  <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="c-table">Table number</Label>
                  <Input id="c-table" value={table} onChange={(e) => setTable(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-food">Ordered food</Label>
                <Input id="c-food" value={food} onChange={(e) => setFood(e.target.value)} placeholder="e.g. Pizza" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-msg">Complaint message</Label>
                <Textarea id="c-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} required />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Photo (optional)</Label>
                  <div
                    onClick={() => photoRef.current?.click()}
                    className="border-2 border-dashed border-border rounded-lg p-3 cursor-pointer hover:border-primary/50 text-center"
                  >
                    {photoPrev ? (
                      <img src={photoPrev} alt="" className="mx-auto h-20 rounded" />
                    ) : (
                      <div className="text-muted-foreground py-2 text-xs">
                        <Upload className="h-5 w-5 mx-auto mb-1" />
                        Upload photo
                      </div>
                    )}
                    <input ref={photoRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Payment screenshot (optional)</Label>
                  <div
                    onClick={() => receiptRef.current?.click()}
                    className="border-2 border-dashed border-border rounded-lg p-3 cursor-pointer hover:border-primary/50 text-center"
                  >
                    {receiptPrev ? (
                      <img src={receiptPrev} alt="" className="mx-auto h-20 rounded" />
                    ) : (
                      <div className="text-muted-foreground py-2 text-xs">
                        <Upload className="h-5 w-5 mx-auto mb-1" />
                        Upload receipt
                      </div>
                    )}
                    <input ref={receiptRef} type="file" accept="image/*" hidden onChange={handleReceipt} />
                  </div>
                </div>
              </div>
              <Button
                type="submit"
                disabled={sending}
                size="lg"
                className="w-full gradient-gold text-primary-foreground"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send via WhatsApp
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default ComplaintSection;
