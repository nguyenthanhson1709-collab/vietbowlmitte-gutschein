-- Kaufbeleg: optionale Firma und Rechnungsadresse zur Bestellung
alter table public.gs_orders
  add column if not exists billing_company text check (length(billing_company) <= 120),
  add column if not exists billing_address text check (length(billing_address) <= 200);
