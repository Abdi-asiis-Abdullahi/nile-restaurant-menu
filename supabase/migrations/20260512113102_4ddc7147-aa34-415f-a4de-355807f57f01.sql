
-- Orders table
CREATE TABLE public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_name TEXT NOT NULL,
  table_number TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, accepted, served, canceled
  payment_method TEXT,
  payment_receipt_url TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending', -- pending, accepted, rejected
  trashed BOOLEAN NOT NULL DEFAULT false,
  customer_session TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.complaints (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_name TEXT NOT NULL,
  food_name TEXT,
  table_number TEXT,
  message TEXT NOT NULL,
  image_url TEXT,
  receipt_url TEXT,
  kind TEXT NOT NULL DEFAULT 'general', -- general, not_arrived
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;

-- Public read/insert/update (single-restaurant demo, admin gate is client-side)
CREATE POLICY "orders_public_select" ON public.orders FOR SELECT USING (true);
CREATE POLICY "orders_public_insert" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "orders_public_update" ON public.orders FOR UPDATE USING (true);

CREATE POLICY "complaints_public_select" ON public.complaints FOR SELECT USING (true);
CREATE POLICY "complaints_public_insert" ON public.complaints FOR INSERT WITH CHECK (true);

-- Realtime
ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER TABLE public.complaints REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.complaints;

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('receipts', 'receipts', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "receipts_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'receipts');
CREATE POLICY "receipts_public_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'receipts');
