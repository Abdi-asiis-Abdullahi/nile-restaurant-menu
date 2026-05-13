const KEY = "nile_customer_session_v1";

export const getCustomerSession = (): string => {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
};

export const PAYMENT_RECIPIENT = "619688385";
export const COMPLAINT_WHATSAPP = "252619688385";
