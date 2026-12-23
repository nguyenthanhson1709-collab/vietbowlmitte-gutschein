// Tạo đơn Gutschein + phiên thanh toán Stripe Checkout.
// Body: { amount, quantity (1–30), message, buyer_name, buyer_email, gift, recipient_name, recipient_email, billing_company?, billing_address?, photo?: "data:image/jpeg;base64,..." }
// Trả { url } để trình duyệt chuyển sang trang thanh toán của Stripe.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const RID = "b9ebdf92-a0aa-4033-a715-7f57af23900a"; // Vietbowl Mitte GmbH (Potsdamer Platz)
const SITE = "https://gutschein.vietbowlmitte.de";
const ORIGINS = [SITE];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : SITE,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
const clean = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

Deno.serve(async (req) => {
  const h = cors(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) return json({ error: "not_configured" }, 503);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "body" }, 400); }
  const amount = Math.round(Number(b.amount) * 100) / 100;
  if (!(amount >= 10 && amount <= 500)) return json({ error: "amount" }, 400);
  const quantity = b.quantity === undefined ? 1 : Number(b.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 30) return json({ error: "quantity" }, 400);
  const buyer_name = clean(b.buyer_name, 80);
  const buyer_email = clean(b.buyer_email, 120).toLowerCase();
  if (!buyer_name) return json({ error: "buyer_name" }, 400);
  if (!EMAIL.test(buyer_email)) return json({ error: "buyer_email" }, 400);
  const gift = b.gift === true;
  const recipient_name = gift ? clean(b.recipient_name, 80) : "";
  const recipient_email = gift ? clean(b.recipient_email, 120).toLowerCase() : "";
  if (gift && !EMAIL.test(recipient_email)) return json({ error: "recipient_email" }, 400);
  const message = clean(b.message, 140);
  const billing_company = clean(b.billing_company, 120);
  const billing_address = clean(b.billing_address, 200);

  const id = crypto.randomUUID();
  let photo_path: string | null = null;
  if (typeof b.photo === "string" && b.photo.startsWith("data:image/")) {
    const m = b.photo.match(/^data:(image\/(jpeg|png));base64,(.+)$/);
    if (!m) return json({ error: "photo" }, 400);
    const bytes = Uint8Array.from(atob(m[3]), (c) => c.charCodeAt(0));
    if (bytes.length > 6_000_000) return json({ error: "photo_size" }, 400);
    photo_path = `photos/${id}.${m[2] === "png" ? "png" : "jpg"}`;
    const { error } = await db.storage.from("gs-files").upload(photo_path, bytes, { contentType: m[1] });
    if (error) return json({ error: "photo_upload" }, 500);
  }

  const { error: oErr } = await db.from("gs_orders").insert({
    id, restaurant_id: RID, amount, quantity, buyer_name, buyer_email, gift,
    recipient_name: recipient_name || null, recipient_email: recipient_email || null,
    message: message || null, photo_path,
    billing_company: billing_company || null, billing_address: billing_address || null,
  });
  if (oErr) return json({ error: "server" }, 500);

  const euro = amount.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const f = new URLSearchParams({
    mode: "payment",
    locale: "de",
    customer_email: buyer_email,
    client_reference_id: id,
    "metadata[order_id]": id,
    "payment_intent_data[metadata][order_id]": id,
    "payment_intent_data[description]": `${quantity > 1 ? quantity + " × " : ""}Gutschein ${euro} € VietBowl Potsdamer Platz`,
    "line_items[0][quantity]": String(quantity),
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(Math.round(amount * 100)),
    "line_items[0][price_data][product_data][name]": `Gutschein ${euro} €`,
    "line_items[0][price_data][product_data][description]": "VietBowl Potsdamer Platz · per E-Mail als PDF · 3 Jahre gültig",
    success_url: `${SITE}/danke/?o=${id}`,
    cancel_url: `${SITE}/?abgebrochen=1`,
    expires_at: String(Math.floor(Date.now() / 1000) + 60 * 60),
  });
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: f,
  });
  const s = await r.json();
  if (!r.ok || !s.url) {
    await db.from("gs_orders").update({ status: "failed", mail_error: s?.error?.message ?? "stripe" }).eq("id", id);
    return json({ error: "stripe" }, 502);
  }
  await db.from("gs_orders").update({ stripe_session: s.id }).eq("id", id);
  return json({ url: s.url });
});
