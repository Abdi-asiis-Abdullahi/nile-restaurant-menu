import { Order } from "@/hooks/useOrders";
import { UtensilsCrossed } from "lucide-react";

interface Props {
  order: Order;
}

// Hidden printable receipt — only visible during window.print()
const Receipt = ({ order }: Props) => {
  const date = new Date(order.created_at).toLocaleString();
  return (
    <div className="receipt-print fixed inset-0 bg-white text-black p-8 overflow-auto z-[9999] hidden print:block">
      <div className="max-w-sm mx-auto" style={{ fontFamily: "monospace" }}>
        <div className="text-center mb-4 pb-3 border-b-2 border-dashed border-black">
          <div className="flex items-center justify-center gap-2 mb-1">
            <UtensilsCrossed className="h-5 w-5" />
            <h1 className="text-xl font-bold">Nile Restaurant</h1>
          </div>
          <p className="text-xs">Zoobe, Opposite Safari Apartments</p>
          <p className="text-xs">+2520771883469</p>
        </div>

        <div className="text-xs space-y-1 mb-3">
          <div className="flex justify-between">
            <span>Order ID:</span>
            <span className="font-bold">#{order.id.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="flex justify-between">
            <span>Date:</span>
            <span>{date}</span>
          </div>
          <div className="flex justify-between">
            <span>Customer:</span>
            <span>{order.customer_name}</span>
          </div>
          <div className="flex justify-between">
            <span>Table:</span>
            <span>{order.table_number}</span>
          </div>
          <div className="flex justify-between">
            <span>Payment:</span>
            <span>{order.payment_method ?? "—"}</span>
          </div>
        </div>

        <div className="border-t border-b border-dashed border-black py-2 my-2">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-black">
                <th className="text-left">Item</th>
                <th className="text-center">Qty</th>
                <th className="text-right">Price</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.id}>
                  <td className="text-left py-0.5">{i.name}</td>
                  <td className="text-center">{i.qty}</td>
                  <td className="text-right">${i.price.toFixed(2)}</td>
                  <td className="text-right">${(i.price * i.qty).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between text-base font-bold border-b-2 border-dashed border-black py-2">
          <span>TOTAL</span>
          <span>${Number(order.total).toFixed(2)}</span>
        </div>

        <p className="text-center text-xs mt-4">Thank you for dining with us!</p>
      </div>
    </div>
  );
};

export default Receipt;
