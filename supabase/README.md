# Datenbank

Die Gutschein-Tabellen liegen im Supabase-Projekt **nha-hang-app** (ctjttdnkauhnybfnxgef), Präfix `gs_`.

- `gs_vouchers`: ein Gutschein (Code VBM-XXXX-XXXX, Wert, gültig bis, Käufer, Gruß, Foto)
- `gs_redemptions`: jede Einlösung mit Betrag und Name des Mitarbeiters
- RPC `gs_me(rid)`, `gs_lookup(code)`, `gs_redeem(code, betrag)` für die Seite /mitarbeiter
- Rechte: wie die Tisch-App (`nh_bk_access` = Mitarbeiter mit PIN, `nh_bk_manage` = Chef sieht Übersicht)
- Edge Function `gs-pin-login`: PIN-Anmeldung (Kopie von nh-bk-pin-login mit CORS für gutschein.vietbowlmitte.de)

Migrationen: 050_gs_vouchers, 051_gs_revoke_helpers (angewendet am 30.11.2026), 052_gs_quantity (Anzahl pro Bestellung, Datei supabase/052_gs_quantity.sql).
Testgutschein: VBM-TEST-2026 (50 €, source = test).
Anzahl pro Bestellung: 1–30 Gutscheine, ein PDF mit einer Seite pro Gutschein (seit 07.12.2026).
