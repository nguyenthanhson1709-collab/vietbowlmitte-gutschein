// Button "Vertrag widerrufen" (§ 356a BGB): nimmt die Widerrufserklärung an, speichert sie
// und bestätigt den Eingang sofort per E-Mail (Inhalt + Datum/Uhrzeit), Kopie an das Restaurant.
// Body: { name, email, ref }  (ref = Gutscheincode VBM-XXXX-XXXX oder 8-stellige Bestellnummer)
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const RID = "b9ebdf92-a0aa-4033-a715-7f57af23900a";
const SITE = "https://gutschein.vietbowlmitte.de";
const FROM = Deno.env.get("MAIL_FROM") ?? "potsdamerplatz@vietbowl.de";
const NAME = "VietBowl Potsdamer Platz";
const FIRM = "Vietbowl Mitte GmbH, Marlene-Dietrich-Platz 1, 10785 Berlin";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const cors = (req: Request) => ({
  "Access-Control-Allow-Origin": req.headers.get("origin") === SITE ? SITE : SITE,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const clean = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

async function brevo(payload: unknown) {
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`brevo ${r.status} ${(await r.text()).slice(0, 200)}`);
}

Deno.serve(async (req) => {
  const h = cors(req);
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "body" }, 400); }
  const name = clean(b.name, 80);
  const email = clean(b.email, 120).toLowerCase();
  const ref = clean(b.ref, 40).toUpperCase();
  if (!name) return json({ error: "name" }, 400);
  if (!EMAIL.test(email)) return json({ error: "email" }, 400);
  if (ref.length < 6) return json({ error: "ref" }, 400);

  // gegen Mehrfachklicks: gleiche Erklärung innerhalb von 10 Minuten nur einmal
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { data: dup } = await db.from("gs_withdrawals").select("id, created_at").eq("email", email).eq("ref", ref).gte("created_at", since).maybeSingle();
  if (dup) return json({ ok: true, at: dup.created_at });

  // Bestellung/Gutschein zuordnen (nur zur Info fürs Restaurant; der Widerruf gilt auch ohne Treffer)
  let voucher_id: string | null = null, order_id: string | null = null;
  const code = ref.replace(/\s+/g, "");
  if (/^VBM-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    const { data: v } = await db.from("gs_vouchers").select("id, order_id").eq("code", code).maybeSingle();
    if (v) { voucher_id = v.id; order_id = v.order_id; }
  } else if (/^[0-9A-F]{8}$/.test(code)) {
    const { data: os } = await db.from("gs_orders").select("id").eq("restaurant_id", RID)
      .gte("id", code.toLowerCase() + "-0000-0000-0000-000000000000").lte("id", code.toLowerCase() + "-ffff-ffff-ffff-ffffffffffff").limit(2);
    if (os?.length === 1) order_id = os[0].id;
  }

  const { data: w, error } = await db.from("gs_withdrawals").insert({ restaurant_id: RID, name, email, ref, voucher_id, order_id }).select("id, created_at").single();
  if (error) return json({ error: "server" }, 500);
  const at = new Date(w.created_at).toLocaleString("de-DE", { timeZone: "Europe/Berlin", dateStyle: "medium", timeStyle: "medium" });

  const sender = { name: NAME, email: FROM };
  try {
    await brevo({
      sender, replyTo: sender, to: [{ email, name }],
      subject: `Eingangsbestätigung Ihres Widerrufs – ${NAME}`,
      htmlContent: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#211A15;max-width:560px">
<p>Hallo ${esc(name)},</p>
<p>wir bestätigen den Eingang Ihrer Widerrufserklärung.</p>
<table cellpadding="6" style="border-collapse:collapse;font-size:14px">
<tr><td style="color:#7a6e64">Eingegangen am</td><td><b>${at}</b></td></tr>
<tr><td style="color:#7a6e64">Name</td><td>${esc(name)}</td></tr>
<tr><td style="color:#7a6e64">E-Mail</td><td>${esc(email)}</td></tr>
<tr><td style="color:#7a6e64">Vertrag</td><td>${esc(ref)}</td></tr>
<tr><td style="color:#7a6e64">Erklärung</td><td>Hiermit widerrufe ich den oben genannten Vertrag über den Kauf eines Gutscheins.</td></tr>
</table>
<p>Wir erstatten den Betrag innerhalb von 14 Tagen über das ursprüngliche Zahlungsmittel. Ist der Gutschein bereits teilweise eingelöst, erstatten wir das Restguthaben. Der Gutschein wird gesperrt.</p>
<p>Viele Grüße<br>${NAME}<br><span style="color:#7a6e64;font-size:13px">${FIRM} · ${FROM} · <a href="${SITE}/widerruf/">Widerrufsbelehrung</a></span></p></div>`,
    });
    await db.from("gs_withdrawals").update({ mail_sent_at: new Date().toISOString() }).eq("id", w.id);
  } catch (e) {
    await db.from("gs_withdrawals").update({ mail_error: String((e as Error).message).slice(0, 300) }).eq("id", w.id);
  }
  await brevo({
    sender, to: [{ email: FROM, name: NAME }], replyTo: { email, name },
    subject: `[Widerruf] ${ref} · ${name}`,
    htmlContent: `<p>Neuer Widerruf über den Button auf ${SITE}:</p><p>Eingegangen: <b>${at}</b><br>Name: ${esc(name)}<br>E-Mail: ${esc(email)}<br>Vertrag: ${esc(ref)}${voucher_id || order_id ? " (Bestellung gefunden)" : " (<b>keine passende Bestellung gefunden</b>, bitte prüfen)"}</p><p>Bitte innerhalb von 14 Tagen in Stripe erstatten (ggf. nur das Restguthaben) und den Gutschein sperren.</p>`,
  }).catch(() => {});
  return json({ ok: true, at });
});
