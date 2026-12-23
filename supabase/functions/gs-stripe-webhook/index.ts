// Stripe-Webhook: nach erfolgreicher Zahlung Gutschein anlegen, PDF bauen, per E-Mail (Brevo) senden.
// Events: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.expired.
// Secrets: STRIPE_WEBHOOK_SECRET, BREVO_API_KEY, optional MAIL_FROM, OWNER_COPY ("off" = keine Kopie).
// Idempotent: Stripe darf dasselbe Event mehrmals schicken; Gutschein und Mail entstehen nur einmal.
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildVoucherPdf, euro } from "./pdf.ts";
import { buildBelegPdf } from "./beleg.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const FROM = Deno.env.get("MAIL_FROM") ?? "potsdamerplatz@vietbowl.de";
const COPY = Deno.env.get("OWNER_COPY") ?? FROM;
const NAME = "VietBowl Potsdamer Platz";
const ADDRESS = "Marlene-Dietrich-Platz 1, 10785 Berlin";
const LOGO = "https://potsdamerplatz.vietbowl.de/img/logo-mail.png";
const SITE = "https://gutschein.vietbowlmitte.de";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const hexOf = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const dmy = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${d}.${m}.${y}`; };
const berlinDay = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }); // YYYY-MM-DD

async function verify(body: string, header: string | null, secret: string) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=", 2) as [string, string]));
  const t = Number(parts.t);
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = hexOf(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${body}`)));
  return sigs.some((s) => s.length === mac.length && [...s].every((c, i) => c === mac[i]));
}

async function brevo(payload: unknown) {
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`brevo ${r.status} ${(await r.text()).slice(0, 200)}`);
}

function mailHtml(o: any, vs: any[], forRecipient: boolean, beleg = false) {
  const v = vs[0], n = vs.length;
  const what = n > 1 ? `${n} Gutscheine über je <b>${euro(+v.value)}</b>` : `einen Gutschein über <b>${euro(+v.value)}</b>`;
  const hello = forRecipient ? (o.recipient_name || "") : o.buyer_name;
  const intro = forRecipient
    ? `${esc(o.buyer_name)} schenkt Ihnen ${what} für ${NAME}.`
    : o.gift
      ? `vielen Dank für Ihren Einkauf! ${n > 1 ? `Die ${n} Gutscheine wurden` : "Der Gutschein wurde"} auch an ${esc(o.recipient_name || o.recipient_email)} geschickt. Hier ist Ihre Kopie.`
      : `vielen Dank für Ihren Einkauf! ${n > 1 ? `Ihre ${n} Gutscheine über je <b>${euro(+v.value)}</b> sind` : `Ihr Gutschein über <b>${euro(+v.value)}</b> ist`} im Anhang als PDF${n > 1 ? " (eine Seite pro Gutschein)" : ""}.`;
  const msg = v.message ? `<p style="margin:0 0 18px;padding:14px 16px;background:#FFF7EE;border-left:4px solid #F68712;font-size:16px;line-height:1.5;color:#211A15">${esc(v.message)}</p>` : "";
  const row = (k: string, x: string) => `<tr><td style="padding:8px 0;color:#7a6e64;font-size:14px;border-bottom:1px solid #f0e8df;width:42%">${k}</td><td style="padding:8px 0;font-size:15px;font-weight:bold;color:#211A15;border-bottom:1px solid #f0e8df">${x}</td></tr>`;
  const rows = (n > 1 ? row("Anzahl", String(n)) + row("Wert je Gutschein", euro(+v.value)) : row("Wert", euro(+v.value)))
    + row(n > 1 ? "Codes" : "Code", vs.map((x) => x.code).join("<br>")) + row("Gültig bis", dmy(v.valid_until));
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#f4efe9">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe9;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#211A15">
<tr><td style="background:#15110E;padding:22px 28px;text-align:center"><img src="${LOGO}" width="120" alt="VietBowl" style="display:inline-block;width:120px;height:auto;border:0"><div style="color:#F7A21B;font-size:12px;letter-spacing:3px;margin-top:6px">POTSDAMER PLATZ</div></td></tr>
<tr><td style="height:5px;background:#F68712"></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3">${forRecipient ? (n > 1 ? "Gutscheine für Sie" : "Ein Gutschein für Sie") : (n > 1 ? "Ihre Gutscheine" : "Ihr Gutschein")}</h1>
<p style="margin:0 0 6px;font-size:15px">Hallo${hello ? " " + esc(hello) : ""},</p>
<p style="margin:0 0 18px;font-size:15px;line-height:1.5;color:#4a4039">${intro}</p>
${msg}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px">${rows}</table>
<p style="margin:0 0 6px;font-size:14px;line-height:1.5;color:#4a4039">${n > 1 ? "Jede Seite im PDF ist ein eigener Gutschein mit eigenem QR-Code. Einfach ausdrucken oder auf dem Handy zeigen." : "Den Gutschein im Anhang einfach ausdrucken oder auf dem Handy zeigen."} Teileinlösung ist möglich, der Rest bleibt auf dem Gutschein.</p>
${beleg ? `<p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:#4a4039">Ihren Kaufbeleg finden Sie als zweites PDF im Anhang.</p>` : ""}
</td></tr>
<tr><td style="background:#faf6f1;padding:18px 28px;font-size:13px;line-height:1.6;color:#7a6e64">
<b style="color:#211A15">${NAME}</b><br>${ADDRESS}<br>030 25931200 · <a href="mailto:${FROM}" style="color:#7a6e64">${FROM}</a><br>
<span style="font-size:12px">Vietbowl Mitte GmbH · <a href="${SITE}/impressum/" style="color:#7a6e64">Impressum</a> · <a href="${SITE}/agb/" style="color:#7a6e64">AGB</a> · <a href="${SITE}/widerruf/" style="color:#7a6e64">Widerruf</a> · <a href="${SITE}/datenschutz/" style="color:#7a6e64">Datenschutz</a></span></td></tr>
</table></td></tr></table></body></html>`;
}

async function fulfil(orderId: string, sessionId: string, live: boolean) {
  const { data: o } = await db.from("gs_orders").select("*").eq("id", orderId).maybeSingle();
  if (!o) throw new Error("order not found");
  if (o.mail_sent_at) return "already done";
  const n = Math.min(30, Math.max(1, o.quantity ?? 1));

  // 1) Gutscheine (genau n pro Bestellung; bei Wiederholung werden vorhandene wiederverwendet)
  const { data: have } = await db.from("gs_vouchers").select("*").eq("order_id", o.id).order("order_idx");
  const vs: any[] = [];
  for (const x of have ?? []) if (x.order_idx < n) vs[x.order_idx] = x;
  if (!vs[0] && o.voucher_id) vs[0] = (await db.from("gs_vouchers").select("*").eq("id", o.voucher_id).single()).data; // ältere Bestellungen
  const today = berlinDay();
  const [y, m, d] = today.split("-");
  const valid = `${+y + 3}-${m}-${d === "29" && m === "02" ? "28" : d}`;
  for (let i = 0; i < n; i++) {
    if (vs[i]) continue;
    const { data: code, error: cErr } = await db.rpc("gs_new_code");
    if (cErr || !code) throw new Error("code " + cErr?.message);
    const ins = await db.from("gs_vouchers").insert({
      restaurant_id: o.restaurant_id, code, value: o.amount, valid_until: valid,
      buyer_name: o.buyer_name, buyer_email: o.buyer_email, recipient_name: o.recipient_name, recipient_email: o.recipient_email,
      message: o.message, photo_path: o.photo_path, source: live ? "online" : "test", stripe_session: sessionId, // Stripe-Testmodus zählt nicht in der Übersicht
      order_id: o.id, order_idx: i,
    }).select("*").single();
    if (ins.error) {
      // zweites Event gleichzeitig: Gutschein existiert schon
      vs[i] = (await db.from("gs_vouchers").select("*").eq("order_id", o.id).eq("order_idx", i).maybeSingle()).data;
      if (!vs[i]) throw new Error("voucher " + ins.error.message);
    } else vs[i] = ins.data;
  }
  if (o.status !== "paid") {
    await db.from("gs_orders").update({ status: "paid", paid_at: new Date().toISOString(), voucher_id: vs[0].id, stripe_session: sessionId }).eq("id", o.id);
  }
  const v = vs[0];

  // 2) PDF (eine Seite pro Gutschein)
  let photo: { bytes: Uint8Array; type: "jpg" | "png" } | null = null;
  if (v.photo_path) {
    const { data } = await db.storage.from("gs-files").download(v.photo_path);
    if (data) photo = { bytes: new Uint8Array(await data.arrayBuffer()), type: v.photo_path.endsWith(".png") ? "png" : "jpg" };
  }
  const orderNo = o.id.slice(0, 8).toUpperCase();
  const pdf = await buildVoucherPdf(vs.map((x) => ({
    code: x.code, value: +x.value, message: x.message, validUntil: x.valid_until,
    createdAt: berlinDay(new Date(x.created_at)), orderNo, photo,
  })));
  const pdf_path = n > 1 ? `pdfs/${orderNo}-${n}x.pdf` : `pdfs/${v.code}.pdf`;
  await db.storage.from("gs-files").upload(pdf_path, pdf, { contentType: "application/pdf", upsert: true });
  await db.from("gs_orders").update({ pdf_path }).eq("id", o.id);

  // 3) E-Mails
  const attachment = [{ name: n > 1 ? `Gutscheine-${n}x-${orderNo}.pdf` : `Gutschein-${v.code}.pdf`, content: b64(pdf) }];
  const sender = { name: NAME, email: FROM };
  // Kaufbeleg nur an den Käufer. Scheitert er, geht der Gutschein trotzdem raus.
  let beleg: { name: string; content: string }[] = [];
  try {
    const b = await buildBelegPdf({ orderNo, date: berlinDay(new Date(v.created_at)), quantity: n, value: +v.value, codes: vs.map((x) => x.code),
      name: o.buyer_name, company: o.billing_company, address: o.billing_address, test: v.source === "test" });
    await db.storage.from("gs-files").upload(`belege/${orderNo}.pdf`, b, { contentType: "application/pdf", upsert: true });
    beleg = [{ name: `Kaufbeleg-${orderNo}.pdf`, content: b64(b) }];
  } catch (e) { console.error("beleg", orderNo, e); }
  const subject = n > 1 ? `Ihre ${n} Gutscheine über je ${euro(+v.value)} – ${NAME}` : `Ihr Gutschein über ${euro(+v.value)} – ${NAME}`;
  await brevo({ sender, replyTo: sender, to: [{ email: o.buyer_email, name: o.buyer_name }], subject, htmlContent: mailHtml(o, vs, false, beleg.length > 0), attachment: [...attachment, ...beleg] });
  if (o.gift && o.recipient_email && o.recipient_email !== o.buyer_email) {
    await brevo({ sender, replyTo: sender, to: [{ email: o.recipient_email, name: o.recipient_name || undefined }],
      subject: `${o.buyer_name} schenkt Ihnen ${n > 1 ? n + " Gutscheine" : "einen Gutschein"} – ${NAME}`, htmlContent: mailHtml(o, vs, true), attachment });
  }
  await db.from("gs_orders").update({ mail_sent_at: new Date().toISOString(), mail_error: null }).eq("id", o.id);
  if (COPY !== "off") {
    const codes = vs.map((x) => x.code).join(", ");
    await brevo({ sender, to: [{ email: COPY, name: NAME }], replyTo: { email: o.buyer_email, name: o.buyer_name },
      subject: `[Gutschein verkauft] ${n > 1 ? n + " × " : ""}${euro(+v.value)} · ${n > 1 ? orderNo : v.code} · ${o.buyer_name}`,
      htmlContent: `<p>Neuer Online-Kauf:</p><p><b>${n > 1 ? n + " × " : ""}${euro(+v.value)}</b>${n > 1 ? ` = ${euro(n * +v.value)}` : ""} · gültig bis ${dmy(v.valid_until)}<br>Codes: ${codes}<br>Käufer: ${esc(o.buyer_name)} (${esc(o.buyer_email)})${o.billing_company ? `<br>Firma: ${esc(o.billing_company)}, ${esc(o.billing_address || "")}` : ""}${o.gift ? `<br>Beschenkt: ${esc(o.recipient_name || "")} (${esc(o.recipient_email || "")})` : ""}</p><p><a href="${SITE}/mitarbeiter/">Übersicht öffnen</a></p>` }).catch(() => {});
  }
  return "sent";
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secret) return new Response("not configured", { status: 503 });
  const body = await req.text();
  if (!(await verify(body, req.headers.get("stripe-signature"), secret))) return new Response("bad signature", { status: 400 });

  const ev = JSON.parse(body);
  const s = ev.data?.object ?? {};
  // Nur Bestellungen dieses Shops (metadata.order_id + Eintrag in gs_orders); andere Stripe-Zahlungen
  // auf demselben Konto (z. B. firstvoucher) werden ignoriert.
  const orderId = String(s.metadata?.order_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return new Response("ignored");
  const { data: known } = await db.from("gs_orders").select("id").eq("id", orderId).maybeSingle();
  if (!known) return new Response("ignored");

  if (ev.type === "checkout.session.expired") {
    await db.from("gs_orders").update({ status: "expired" }).eq("id", orderId).eq("status", "pending");
    return new Response("ok");
  }
  if (ev.type === "checkout.session.async_payment_failed") {
    await db.from("gs_orders").update({ status: "failed", mail_error: "payment failed" }).eq("id", orderId).eq("status", "pending");
    return new Response("ok");
  }
  const paidEvent = ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded";
  if (!paidEvent || s.payment_status !== "paid") return new Response("ignored");

  try {
    return new Response(await fulfil(orderId, s.id, s.livemode === true));
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).slice(0, 300);
    await db.from("gs_orders").update({ mail_error: msg }).eq("id", orderId);
    return new Response(msg, { status: 500 }); // Stripe versucht es später erneut
  }
});
