-- Widerrufe über den Button "Vertrag widerrufen" (§ 356a BGB). Nur Service-Role (Edge Function gs-widerruf).
create table if not exists public.gs_withdrawals (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  ref text not null,            -- Gutscheincode oder Bestellnummer, wie eingegeben
  voucher_id uuid references public.gs_vouchers(id),
  order_id uuid references public.gs_orders(id),
  mail_sent_at timestamptz,
  mail_error text
);
alter table public.gs_withdrawals enable row level security;
create index if not exists gs_withdrawals_email_idx on public.gs_withdrawals (email, created_at);
