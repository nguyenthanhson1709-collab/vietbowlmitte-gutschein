// Status einer Bestellung für die Danke-Seite. GET ?o=<order uuid>
// Gibt nur Status, Betrag, Anzahl und maskierte E-Mail zurück (keinen Code).
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const SITE = "https://gutschein.vietbowlmitte.de";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const mask = (e: string | null) => {
  if (!e) return null;
  const [u, d] = e.split("@");
  return `${u.slice(0, 2)}${"•".repeat(Math.max(1, u.length - 2))}@${d}`;
};

Deno.serve(async (req) => {
  const h = {
    "Access-Control-Allow-Origin": SITE,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const o = new URL(req.url).searchParams.get("o") ?? "";
  if (!UUID.test(o)) return new Response(JSON.stringify({ error: "id" }), { status: 400, headers: h });
  const { data } = await db.from("gs_orders")
    .select("status, amount, quantity, buyer_email, gift, recipient_email, mail_sent_at, created_at").eq("id", o).maybeSingle();
  if (!data) return new Response(JSON.stringify({ error: "not_found" }), { status: 404, headers: h });
  return new Response(JSON.stringify({
    status: data.status, amount: +data.amount, quantity: data.quantity ?? 1, sent: !!data.mail_sent_at,
    to: mask(data.buyer_email), gift_to: data.gift ? mask(data.recipient_email) : null,
  }), { headers: h });
});
