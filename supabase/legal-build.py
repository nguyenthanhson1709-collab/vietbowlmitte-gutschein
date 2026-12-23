# Erzeugt /impressum, /agb, /widerruf, /datenschutz, /vertrag-widerrufen für gutschein.vietbowlmitte.de
import os, re, html
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GF   = os.environ.get("GF",   "Nguyen Thanh Son")          # Geschäftsführer
REG  = os.environ.get("REG",  "Amtsgericht Charlottenburg, HRB 279968 B")          # z. B. Amtsgericht Charlottenburg, HRB 123456 B
UST  = os.environ.get("UST",  "DE459496950")
ADDR = os.environ.get("ADDR", "Marlene-Dietrich-Platz 1, 10785 Berlin")
STAND = "30.11.2026"
ph = lambda v, label: html.escape(v) if v else f'<mark>[{label}]</mark>'
FIRM = "Vietbowl Mitte GmbH"
ADR_HTML = html.escape(ADDR).replace(", ", "<br>")
MAIL = "potsdamerplatz@vietbowl.de"
TEL = "030 25931200"

logo = re.search(r'<svg width="0" height="0"[^\n]*?</svg>', open(f"{R}/index.html").read()).group(0)

def page(slug, title, body):
    nav = " · ".join(f'<a href="/{s}/"{" aria-current=page" if s==slug else ""}>{t}</a>' for s,t in
        [("impressum","Impressum"),("agb","AGB"),("widerruf","Widerruf"),("datenschutz","Datenschutz")])
    return f'''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#1F1915">
<link rel="icon" href="/favicon.png">
<title>{title} · VietBowl Gutschein</title>
<link rel="stylesheet" href="/fonts/fonts.css">
<style>
:root{{color-scheme:dark;--bg:#15110E;--herb:#1F1915;--ink:#F4ECE5;--muted:#AA9D92;--red:#F68712;--line:#3A3029}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 Figtree,system-ui,sans-serif}}
header{{background:var(--herb);border-bottom:1px solid var(--line);padding:14px max(5vw,16px)}}
header a{{display:inline-flex;align-items:center;gap:12px;color:var(--red);text-decoration:none}}
header svg{{width:92px;height:47px}}header small{{font:600 15px Figtree,sans-serif;color:var(--muted)}}
main{{max-width:760px;margin:0 auto;padding:40px 16px 56px}}
h1{{font:400 clamp(30px,5vw,42px)/1.1 "Bagel Fat One",Figtree,sans-serif;margin:0 0 6px}}
h2{{font-size:19px;margin:32px 0 8px}}
p,li{{color:#E2D8CF}}a{{color:#FF9C33}}
.stand{{color:var(--muted);font-size:14px;margin:0 0 24px}}
.box{{background:var(--herb);border:1px solid var(--line);border-radius:14px;padding:16px 20px;margin:16px 0}}
mark{{background:#F5CF4F;color:#15110E;padding:0 4px;border-radius:4px}}
footer{{border-top:1px solid var(--line);padding:20px 16px;text-align:center;font-size:14px;color:var(--muted)}}
footer a{{color:var(--muted)}}footer a[aria-current]{{color:var(--ink);text-decoration:none}}
.wbtn{{display:inline-block;margin-top:12px;padding:8px 16px;border:1px solid var(--muted);border-radius:999px;color:var(--ink)!important;text-decoration:none;font-weight:600}}
label{{display:block;font-weight:600;margin:16px 0 6px}}input{{width:100%;padding:12px 14px;border-radius:10px;border:1px solid var(--line);background:var(--herb);color:var(--ink);font:inherit}}
button.go{{margin-top:22px;padding:14px 22px;border:0;border-radius:999px;background:var(--red);color:#15110E;font:700 16px Figtree,sans-serif;cursor:pointer}}button.go:disabled{{opacity:.6}}
.err{{color:#FF8A7A}}
</style>
</head>
<body>
{logo}
<header><a href="/"><svg aria-label="VietBowl"><use href="#vbLogo"/></svg><small>Potsdamer Platz · Gutscheine</small></a></header>
<main>
<h1>{title}</h1>
<p class="stand">Stand: {STAND}</p>
{body}
</main>
<footer>{nav}<br><a href="/">Zum Gutschein‑Shop</a><br><a class="wbtn" href="/vertrag-widerrufen/">Vertrag widerrufen</a></footer>
</body>
</html>
'''

ANBIETER = f'''<p><b>{FIRM}</b><br>{ADR_HTML}</p>
<p>Vertreten durch die Geschäftsführung: {ph(GF,"Name Geschäftsführer/in")}<br>
Registereintrag: {ph(REG,"Amtsgericht, HRB-Nummer")}<br>
Umsatzsteuer-ID: {ph(UST,"USt-IdNr.")}</p>
<p>Telefon: <a href="tel:+493025931200">{TEL}</a><br>E‑Mail: <a href="mailto:{MAIL}">{MAIL}</a></p>'''

impressum = f'''<h2>Angaben gemäß § 5 DDG</h2>
{ANBIETER}
<p>Betrieb des Restaurants VietBowl Potsdamer Platz und des Gutschein‑Shops gutschein.vietbowlmitte.de.</p>
<h2>Verantwortlich für den Inhalt</h2>
<p>{ph(GF,"Name Geschäftsführer/in")}, Anschrift wie oben.</p>
<h2>Verbraucherstreitbeilegung</h2>
<p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
<h2>Weitere Standorte</h2>
<p>Die anderen VietBowl‑Restaurants werden von rechtlich eigenständigen Betreibern geführt. Gutscheine aus diesem Shop gelten nur bei VietBowl Potsdamer Platz.</p>'''

agb = f'''<p>Diese Bedingungen gelten für den Kauf von Gutscheinen über gutschein.vietbowlmitte.de.</p>
<h2>1. Anbieter</h2>
<p>Vertragspartner ist die {FIRM}, {html.escape(ADDR)} (weitere Angaben im <a href="/impressum/">Impressum</a>), Betreiberin des Restaurants VietBowl Potsdamer Platz.</p>
<h2>2. Vertragsschluss</h2>
<p>Die Darstellung der Gutscheine im Shop ist kein bindendes Angebot. Sie wählen Betrag und Gestaltung, geben Ihre Daten ein und werden zur Bezahlseite unseres Zahlungsdienstleisters Stripe weitergeleitet. Mit Klick auf „Bezahlen“ geben Sie ein verbindliches Angebot ab. Der Vertrag kommt zustande, wenn die Zahlung bestätigt ist und wir Ihnen den Gutschein per E‑Mail senden. Vertragssprache ist Deutsch. Wir speichern die Bestelldaten; die Vertragsdaten erhalten Sie mit der Bestätigungs‑E‑Mail.</p>
<h2>3. Preise und Zahlung</h2>
<p>Der Kaufpreis entspricht dem Gutscheinwert (10 bis 500 €). Es fallen keine Versandkosten an. Bezahlt wird über Stripe, zum Beispiel per Karte, Apple Pay, Google Pay oder Klarna; es gelten zusätzlich die Bedingungen des jeweiligen Zahlungsanbieters. Mit dem Gutschein erhalten Sie einen Kaufbeleg. Er weist keine Umsatzsteuer aus, weil sie erst bei der Einlösung entsteht (Mehrzweck‑Gutschein).</p>
<h2>4. Lieferung</h2>
<p>Der Gutschein wird nach Zahlungseingang als PDF an die angegebene E‑Mail‑Adresse gesendet, auf Wunsch zusätzlich direkt an die beschenkte Person. Bitte prüfen Sie die E‑Mail‑Adressen sorgfältig. Kommt keine E‑Mail an, melden Sie sich bitte unter {MAIL}.</p>
<h2>5. Einlösung</h2>
<ul>
<li>Der Gutschein kann im Restaurant VietBowl Potsdamer Platz, Marlene-Dietrich-Platz 1, 10785 Berlin, für Speisen und Getränke eingelöst werden. Er gilt nicht in anderen VietBowl‑Restaurants und nicht für Lieferdienste von Drittanbietern.</li>
<li>Bitte zeigen Sie den QR‑Code oder den Gutscheincode vor dem Bezahlen vor, ausgedruckt oder auf dem Handy.</li>
<li>Teileinlösung ist möglich. Das Restguthaben bleibt auf dem Gutschein und kann bis zum Ablauf genutzt werden.</li>
<li>Eine Barauszahlung des Gutscheinwerts oder eines Restguthabens ist ausgeschlossen, soweit gesetzlich zulässig.</li>
</ul>
<h2>6. Gültigkeit</h2>
<p>Der Gutschein ist drei Jahre ab Kaufdatum gültig. Das Ablaufdatum steht auf dem Gutschein.</p>
<h2>7. Verlust und Missbrauch</h2>
<p>Wer den Code vorzeigt, kann den Gutschein einlösen. Bitte behandeln Sie den Code wie Bargeld. Bei Verlust können wir den Gutschein mit Nachweis der Bestellung sperren und ein noch vorhandenes Guthaben auf einen neuen Code übertragen, sofern er noch nicht eingelöst wurde.</p>
<h2>8. Widerrufsrecht</h2>
<p>Verbraucherinnen und Verbrauchern steht ein gesetzliches Widerrufsrecht zu. Einzelheiten finden Sie in der <a href="/widerruf/">Widerrufsbelehrung</a>.</p>
<h2>9. Haftung</h2>
<p>Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit sowie bei Verletzung von Leben, Körper oder Gesundheit. Bei leichter Fahrlässigkeit haften wir nur bei Verletzung wesentlicher Vertragspflichten, begrenzt auf den vorhersehbaren, vertragstypischen Schaden.</p>
<h2>10. Schlussbestimmungen</h2>
<p>Es gilt das Recht der Bundesrepublik Deutschland. Gegenüber Verbraucherinnen und Verbrauchern gilt diese Rechtswahl nur, soweit dadurch nicht der Schutz zwingender Vorschriften des Staates ihres gewöhnlichen Aufenthalts entzogen wird. Wir nehmen nicht an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teil.</p>'''

widerruf = f'''<h2>Widerrufsbelehrung</h2>
<h2>Widerrufsrecht</h2>
<p>Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.</p>
<p>Um Ihr Widerrufsrecht auszuüben, müssen Sie uns ({FIRM}, {html.escape(ADDR)}, Telefon {TEL}, E‑Mail {MAIL}) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E‑Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster‑Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.</p>
<p>Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.</p>
<h2>Folgen des Widerrufs</h2>
<p>Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.</p>
<p>Mit dem Widerruf wird der Gutschein gesperrt. Wurde der Gutschein vor dem Widerruf bereits ganz oder teilweise eingelöst, erstatten wir nur das noch nicht eingelöste Guthaben.</p>
<h2>Muster‑Widerrufsformular</h2>
<div class="box"><p>(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)</p>
<p>An {FIRM}, {html.escape(ADDR)}, E‑Mail: {MAIL}</p>
<p>Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*) / die Erbringung der folgenden Dienstleistung (*)</p>
<p>Bestellt am (*) / erhalten am (*)<br>Name des/der Verbraucher(s)<br>Anschrift des/der Verbraucher(s)<br>Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)<br>Datum</p>
<p>(*) Unzutreffendes streichen.</p></div>
<p>Am einfachsten: über den Button <a href="/vertrag-widerrufen/">„Vertrag widerrufen“</a> unten auf jeder Seite, oder eine kurze E‑Mail an {MAIL} mit Gutscheincode oder Bestellnummer.</p>'''

datenschutz = f'''<h2>1. Verantwortlicher</h2>
{ANBIETER}
<h2>2. Aufruf der Website</h2>
<p>Die Seiten werden über GitHub Pages (GitHub Inc., USA) ausgeliefert. Dabei verarbeitet GitHub technisch notwendige Daten wie IP‑Adresse, Zeitpunkt und aufgerufene Seite, um die Seite sicher bereitzustellen (Art. 6 Abs. 1 lit. f DSGVO). GitHub ist unter dem EU‑US Data Privacy Framework zertifiziert. Schriften werden von unserem eigenen Server geladen, es besteht keine Verbindung zu Google Fonts. Wir setzen keine Cookies zu Werbe- oder Analysezwecken und kein Tracking ein.</p>
<h2>3. Gutscheinkauf</h2>
<p>Für den Kauf verarbeiten wir Ihren Namen, Ihre E‑Mail‑Adresse, den Betrag, Ihren persönlichen Gruß, ein optional hochgeladenes Foto sowie, wenn Sie es angeben, Firma und Rechnungsadresse für den Kaufbeleg und, wenn Sie den Gutschein verschenken, Name und E‑Mail der beschenkten Person. Zweck ist die Erstellung, Zustellung und Einlösung des Gutscheins (Art. 6 Abs. 1 lit. b DSGVO). Wenn Sie den Vertrag online widerrufen, speichern wir Name, E‑Mail, Gutscheincode oder Bestellnummer und den Zeitpunkt (Art. 6 Abs. 1 lit. c DSGVO). Bei der Einlösung speichern wir Datum, Betrag und den Namen der Mitarbeiterin oder des Mitarbeiters.</p>
<p>Die Daten liegen bei Supabase (Supabase Inc.) auf Servern in Frankfurt am Main (EU). Mit Supabase besteht ein Auftragsverarbeitungsvertrag.</p>
<h2>4. Zahlung über Stripe</h2>
<p>Die Zahlung wickelt Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Irland, ab. Auf der Bezahlseite gibt Stripe Zahlungsdaten direkt ein; wir erhalten keine Kartendaten, nur die Bestätigung der Zahlung. Stripe kann Daten auch in den USA verarbeiten und ist unter dem EU‑US Data Privacy Framework zertifiziert. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO. Mehr unter <a href="https://stripe.com/de/privacy" rel="noopener">stripe.com/de/privacy</a>.</p>
<h2>5. E‑Mail‑Versand über Brevo</h2>
<p>Den Gutschein versenden wir über Brevo (Sendinblue SAS, 106 boulevard Haussmann, 75008 Paris, Frankreich) im Rahmen eines Auftragsverarbeitungsvertrags. Wir senden nur E‑Mails zur Bestellung, keine Werbung.</p>
<h2>6. Speicherdauer</h2>
<p>Bestell- und Zahlungsdaten bewahren wir wegen handels- und steuerrechtlicher Pflichten bis zu zehn Jahre auf (§ 147 AO, § 257 HGB). Das hochgeladene Foto und der Gruß werden nur für den Gutschein genutzt und spätestens sechs Monate nach Ablauf des Gutscheins gelöscht.</p>
<h2>7. Ihre Rechte</h2>
<p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15 bis 21 DSGVO). Schreiben Sie uns dazu an {MAIL}. Sie können sich außerdem bei einer Datenschutz‑Aufsichtsbehörde beschweren, etwa bei der Berliner Beauftragten für Datenschutz und Informationsfreiheit, Alt‑Moabit 59–61, 10555 Berlin.</p>
<h2>8. Foto‑Upload</h2>
<p>Bitte laden Sie nur Fotos hoch, an denen Sie die Rechte haben und mit deren Nutzung abgebildete Personen einverstanden sind. Das Foto erscheint nur auf dem Gutschein und ist nicht öffentlich abrufbar.</p>'''

widerrufen = f'''<p>Hier können Sie Ihren Gutscheinkauf innerhalb von 14 Tagen widerrufen. Sie erhalten sofort eine Eingangsbestätigung per E‑Mail.</p>
<form id="wf" novalidate>
<label for="wn">Ihr Name</label><input id="wn" autocomplete="name" required maxlength="80">
<label for="we">E‑Mail für die Bestätigung</label><input id="we" type="email" autocomplete="email" required maxlength="120">
<label for="wr">Gutscheincode oder Bestellnummer</label><input id="wr" placeholder="VBM-XXXX-XXXX" required maxlength="40">
<p class="stand" style="margin-top:8px">Steht in Ihrer E‑Mail und auf dem Gutschein‑PDF.</p>
<p class="err" id="werr" hidden></p>
<button class="go" id="wb" type="submit">Widerruf bestätigen</button>
</form>
<div class="box" id="wok" hidden><p><b>Ihr Widerruf ist eingegangen</b> (<span id="wat"></span>). Eine Bestätigung ist an Ihre E‑Mail‑Adresse unterwegs. Wir erstatten den Betrag innerhalb von 14 Tagen.</p></div>
<p>Alternativ per E‑Mail an {MAIL} oder per Post an {FIRM}, {html.escape(ADDR)}. Details in der <a href="/widerruf/">Widerrufsbelehrung</a>.</p>
<script>
{{
const $=id=>document.getElementById(id);
const ANON='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN0anR0ZG5rYXVobnliZm54Z2VmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MTYyMTQsImV4cCI6MjExMTA5MjIxNH0.PkVaUZ-S6ebQRRCge5SuI_4TMPCeKzvHsS0MR8sA040';
$('wf').addEventListener('submit',async e=>{{
  e.preventDefault();
  const name=$('wn').value.trim(),email=$('we').value.trim(),ref=$('wr').value.trim();
  const bad=!name?'Bitte Ihren Namen angeben.':!/^[^\s@]+@[^\s@]+\.[^\s@]{{2,}}$/.test(email)?'Bitte eine gültige E‑Mail angeben.':ref.length<6?'Bitte Gutscheincode oder Bestellnummer angeben.':'';
  $('werr').hidden=!bad;$('werr').textContent=bad;if(bad)return;
  $('wb').disabled=true;$('wb').textContent='Wird gesendet …';
  try{{
    const r=await fetch('https://ctjttdnkauhnybfnxgef.supabase.co/functions/v1/gs-widerruf',{{method:'POST',headers:{{'content-type':'application/json',apikey:ANON,Authorization:'Bearer '+ANON}},body:JSON.stringify({{name,email,ref}})}});
    const j=await r.json();if(!r.ok||!j.ok)throw 0;
    $('wf').hidden=true;$('wat').textContent=j.at;$('wok').hidden=false;
  }}catch{{$('werr').hidden=false;$('werr').textContent='Das hat nicht geklappt. Bitte schreiben Sie uns an {MAIL}.';$('wb').disabled=false;$('wb').textContent='Widerruf bestätigen'}}
}});
}}
</script>'''

for slug, title, body in [("impressum","Impressum",impressum),("agb","AGB",agb),("widerruf","Widerrufsbelehrung",widerruf),("datenschutz","Datenschutz",datenschutz),("vertrag-widerrufen","Vertrag widerrufen",widerrufen)]:
    os.makedirs(f"{R}/{slug}", exist_ok=True)
    open(f"{R}/{slug}/index.html","w").write(page(slug,title,body))
print("ok")
