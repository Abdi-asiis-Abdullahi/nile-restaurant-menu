import { useState } from "react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import MenuSection from "@/components/MenuSection";
import Footer from "@/components/Footer";
import CartSheet from "@/components/CartSheet";
import PaymentDialog from "@/components/PaymentDialog";
import ComplaintSection from "@/components/ComplaintSection";
import CustomerStatusListener from "@/components/CustomerStatusListener";
import { useCart } from "@/hooks/useCart";
import { MenuItem } from "@/data/menu";
import { toast } from "sonner";

const Index = () => {
  const cart = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [customer, setCustomer] = useState({ name: "", table: "" });

  const handleAdd = (item: MenuItem, qty: number) => {
    cart.add(item, qty);
    toast.success(`${item.name} added to cart`);
  };

  const handleCheckout = () => {
    if (!customer.name.trim() || !customer.table.trim()) {
      toast.error("Enter your name and table number");
      return;
    }
    setCartOpen(false);
    setPayOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <CustomerStatusListener />
      <Navbar cartCount={cart.count} onCartClick={() => setCartOpen(true)} />
      <main>
        <Hero />
        <MenuSection onAdd={handleAdd} />
        <ComplaintSection />
      </main>
      <Footer />
      <CartSheet
        open={cartOpen}
        onOpenChange={setCartOpen}
        items={cart.items}
        inc={cart.inc}
        dec={cart.dec}
        remove={cart.remove}
        clear={cart.clear}
        total={cart.total}
        customer={customer}
        setCustomer={setCustomer}
        onCheckout={handleCheckout}
      />
      <PaymentDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        items={cart.items}
        total={cart.total}
        customer={customer}
        onPlaced={() => cart.clear()}
      />
    </div>
  );
};

export default Index;
