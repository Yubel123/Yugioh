# Yu-Gi-Oh!-Kontext für Claude – zuerst lesen

Gespeichert am 28.12.2026. Hauptablage: **GitHub-Repo Yubel123/Yugioh** (öffentlich). Kopie beim Nutzer: Downloads → Claude Code → Yugioh.
Regel (Nutzerwunsch 28.12.2026): Braucht Claude Kontext, liest es zuerst dieses Repo, um zu sehen, was zuletzt gemacht wurde. Nach jeder Arbeit hier auf den neuen Stand bringen, committen und auf `main` pushen: Notizen ersetzen, neues Gespräch in `gespraech-<datum>.md` dazulegen, diese Datei unter „Letzter Stand" anpassen.
**Öffentlich – nie ins Repo:** Nexus-Editor-Links, Duell-Logs und Auswertungen gegen den Gegner (Name ersetzt durch „Gegner"), E-Mail-Adresse, Rohprotokolle, Schlüssel. Diese Daten liegen nur privat in `/areas/` (Cloud-Gedächtnis) und in der Zip beim Nutzer.
Plugin: Der Nutzer erstellt ein Plugin, das Claude lesen muss. Liegt es vor, vor der Arbeit lesen und befolgen. (Stand 28.12.: noch nicht da.)

## Inhalt
| Pfad | Was |
|---|---|
| `gespraech.md` | Lesbare Fassung des ganzen Gesprächs (01.–28.12.2026): Nutzer, Claude, Werkzeugaufrufe als Kurzzeile |
| `notizen/` | Arbeitsnotizen (bisher `notizen/` in der Cloud). Einstieg: `notizen/yugioh-links.md` (Nexus-Links, Regeln, Banlist) |
| `decks/` | Decklisten als YDK-Datei zum Importieren |
| `skills/update`, `skills/eval-duel` | Eigene Skills (`/update`, Duell-Auswertung) |
| `einstellungen/CLAUDE.md` | Globale Nutzerpräferenz (ausdiskutieren statt zustimmen) |
| `combo-simulator/` | Quellcode des Combo-Simulators (index.html, tools/build.py, tools/nexus_scan.json, tools/manual_cards.json). cards.json, decks.json und img/ sind Build-Ausgabe: `cd combo-simulator && python3 tools/build.py` |

## Nutzer und Regeln
- Deutsch antworten. Spielt auf Dueling Nexus als yubel12322. Hauptgegner: Gegner.
- Decks: Blue-Eyes (Hauptdeck), Shaddoll, Shaddoll Infernoid, Phantom Knights, Slifer Rolad, Ashtra.
- Kartentexte immer nachschlagen (db.ygoprodeck.com), nie aus dem Gedächtnis. OPT beachten. Main, Extra und Side betrachten.
- Decklisten immer zuerst per Opera aus den Nexus-Links neu einlesen (neue Tabs; bestehende Editor-Tabs nie neu laden).
- Banlist bei jeder Empfehlung prüfen; neue OCG-/β-Karten ausgenommen.
- Nicht jedes Mal um Erlaubnis fragen, einfach machen.
- Grenzen: nichts kaufen, nicht einloggen, Cardmarket-Wants nicht ändern, keine Bot-Schutz-Umgehung, E-Mail des Nutzers nie nach außen.
- Ideen ausdiskutieren, Ergebnis kurz festhalten.

## Letzter Stand (29.12.2026)
- **Ashtra** (neu, 29.12.): eigenes Nexus-Deck, Main 40, Extra 15, Side 15; mit Tamayori 3 und Yoami (beide noch ohne TCG-Datum). Details `notizen/ashtra-deck.md`, Import-Datei `decks/ashtra.ydk`. Günstigere Kaufversion ohne Tamayori/Yoami/Impulse: `decks/ashtra-kaufversion.ydk`, mit englischen Karten ≈ 262 € inkl. Versand (Stand 29.12.).
- **Slifer Rolad**, Scan 9 (29.12.): Main 40, Extra 15 (neu: Firewall Dragon), Side 12. Guardian Slime und Egyptian God Slime sind raus. Kuriboh - Multiply! 3, Mind Shuffle 2, W:P Fancy Ball neu. Details: `notizen/slifer-deck.md`.
- **Combo-Simulator**, Version 16, mit 7 Decks (neu: „Ashtra Kaufversion“ mit Swordsoul und Spielmarken; bei beiden Ashtra-Decks auch End Phase und Zug des Gegners): https://claude.ai/artifact/6AXkGgrPxJYFV7ah6ZQSkH
  - Bei jedem Update alle Nexus-Listen neu einlesen, `python3 tools/build.py`, neu veröffentlichen.
  - Neue OCG-Karten: Nexus-ID ≠ ygoprodeck-ID, also nach dem Namen suchen. Verweise stehen in `tools/manual_cards.json`.
- Andere 4 Decks: seit dem Scan vom 14.12. auf Nexus nicht geändert (laut Deckübersicht 29.12.).
- **Offen:**
  - Slifer: nur 1 LaD Ritual.
  - Slifer: Testhände.
  - Cardmarket-Suchliste (`notizen/cardmarket-suchliste.md`).
