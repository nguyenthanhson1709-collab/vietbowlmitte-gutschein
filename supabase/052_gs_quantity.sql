-- Mehrere Gutscheine pro Bestellung (Anzahl 1–30), angewendet über Supabase MCP.
alter table public.gs_orders
  add column if not exists quantity int not null default 1 check (quantity between 1 and 30);
alter table public.gs_vouchers
  add column if not exists order_id uuid references public.gs_orders(id),
  add column if not exists order_idx int;
-- Eine Stripe-Sitzung kann jetzt mehrere Gutscheine haben
alter table public.gs_vouchers drop constraint if exists gs_vouchers_stripe_session_key;
create index if not exists gs_vouchers_stripe_session on public.gs_vouchers(stripe_session);
create unique index if not exists gs_vouchers_order_idx on public.gs_vouchers(order_id, order_idx) where order_id is not null;
-- bestehende Bestellungen verknüpfen
update public.gs_vouchers v set order_id = o.id, order_idx = 0
  from public.gs_orders o where o.voucher_id = v.id and v.order_id is null;
