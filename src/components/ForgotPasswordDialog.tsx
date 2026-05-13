import { useEffect, useRef, useState, FormEvent } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Loader2, Check, Phone, KeyRound, ShieldCheck } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = "phone" | "otp" | "reset" | "done";

const ForgotPasswordDialog = ({ open, onOpenChange }: Props) => {
  const { adminPhone, setPassword } = useAdminAuth();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState(adminPhone);
  const [code, setCode] = useState<string[]>(["", "", "", "", "", ""]);
  const [generated, setGenerated] = useState<string>("");
  const [pwd1, setPwd1] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [sending, setSending] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!open) {
      setTimeout(() => {
        setStep("phone");
        setPhone(adminPhone);
        setCode(["", "", "", "", "", ""]);
        setGenerated("");
        setPwd1("");
        setPwd2("");
      }, 200);
    }
  }, [open, adminPhone]);

  const sendCode = async (e: FormEvent) => {
    e.preventDefault();
    if (phone.replace(/\D/g, "").length < 9) return toast.error("Enter a valid phone number");
    setSending(true);
    await new Promise((r) => setTimeout(r, 700));
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setGenerated(otp);
    setSending(false);
    setStep("otp");
    toast.success(`Verification code sent (demo): ${otp}`, { duration: 8000 });
  };

  const handleOtpChange = (i: number, v: string) => {
    const digit = v.replace(/\D/g, "").slice(-1);
    const next = [...code];
    next[i] = digit;
    setCode(next);
    if (digit && i < 5) otpRefs.current[i + 1]?.focus();
  };

  const handleOtpKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !code[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const verifyOtp = (e: FormEvent) => {
    e.preventDefault();
    const entered = code.join("");
    if (entered.length !== 6) return toast.error("Enter all 6 digits");
    if (entered !== generated) return toast.error("Incorrect verification code");
    toast.success("Code verified");
    setStep("reset");
  };

  const submitReset = (e: FormEvent) => {
    e.preventDefault();
    if (pwd1.length < 6) return toast.error("Password must be at least 6 characters");
    if (pwd1 !== pwd2) return toast.error("Passwords do not match");
    setPassword(pwd1);
    toast.success("Password updated. You're logged in.");
    setStep("done");
    setTimeout(() => onOpenChange(false), 600);
  };

  const skip = () => {
    // Skip = log in without changing password (preserve existing)
    const existing = localStorage.getItem("nile_admin_pwd_v1") || "raage6883";
    setPassword(existing);
    onOpenChange(false);
    toast.info("Password unchanged. Logged in.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <div className="mx-auto h-12 w-12 rounded-full gradient-gold flex items-center justify-center mb-2">
            {step === "phone" && <Phone className="h-6 w-6 text-primary-foreground" />}
            {step === "otp" && <ShieldCheck className="h-6 w-6 text-primary-foreground" />}
            {step === "reset" && <KeyRound className="h-6 w-6 text-primary-foreground" />}
            {step === "done" && <Check className="h-6 w-6 text-primary-foreground" />}
          </div>
          <DialogTitle className="text-center text-xl">
            {step === "phone" && "Reset Password"}
            {step === "otp" && "Enter Verification Code"}
            {step === "reset" && "Create New Password"}
            {step === "done" && "Success"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {step === "phone" && "We'll send a 6-digit code to your admin number."}
            {step === "otp" && `Code sent to ${phone}`}
            {step === "reset" && "Choose a new secure password for your admin account."}
            {step === "done" && "Redirecting to dashboard..."}
          </DialogDescription>
        </DialogHeader>

        {step === "phone" && (
          <form onSubmit={sendCode} className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone number</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+252..." />
            </div>
            <Button type="submit" disabled={sending} className="w-full gradient-gold text-primary-foreground">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send Code"}
            </Button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={verifyOtp} className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex gap-2 justify-center">
              {code.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => (otpRefs.current[i] = el)}
                  value={d}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKey(i, e)}
                  inputMode="numeric"
                  maxLength={1}
                  autoFocus={i === 0}
                  className="h-12 w-10 sm:h-14 sm:w-12 text-center text-xl font-bold rounded-lg border-2 border-border focus:border-primary bg-background outline-none transition-smooth"
                />
              ))}
            </div>
            <Button type="submit" className="w-full gradient-gold text-primary-foreground">
              Verify
            </Button>
            <button
              type="button"
              onClick={() => setStep("phone")}
              className="text-xs text-muted-foreground hover:text-primary w-full text-center"
            >
              <ArrowLeft className="h-3 w-3 inline mr-1" /> Change phone number
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={submitReset} className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
            <div className="space-y-2">
              <Label htmlFor="np">New Password</Label>
              <Input id="np" type="password" value={pwd1} onChange={(e) => setPwd1(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="np2">Confirm Password</Label>
              <Input id="np2" type="password" value={pwd2} onChange={(e) => setPwd2(e.target.value)} required />
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={skip}>
                Skip
              </Button>
              <Button type="submit" className="flex-1 gradient-gold text-primary-foreground">
                Save Password
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ForgotPasswordDialog;
