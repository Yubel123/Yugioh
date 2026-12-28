---
name: "update"
description: "Aktualisiert die Liste bzw. das Thema, an dem der Nutzer gerade arbeitet (Deck, Kaufliste, Simulator, Notizen), liest die Quelle neu ein und lädt den neuesten Stand wieder ins Gedächtnis. Auslöser: /update oder die Nachricht „update“."
---

# /update – aktuellen Stand neu einlesen und verinnerlichen

Antworte auf Deutsch, kurz. Nicht um Erlaubnis fragen, einfach machen.

## 1. Thema bestimmen
- Thema = das, woran im Gespräch zuletzt gearbeitet wurde (z. B. Slifer-Deck, Cardmarket-Suchliste, Combo-Simulator).
- Steht hinter /update ein Thema (z. B. „/update shaddoll“), dieses nehmen.
- Kein Gesprächskontext (neue Sitzung): die zuletzt geänderte Datei in `notizen/` nehmen (`ls -t /areas | head`). Im ersten Satz sagen, welches Thema du nimmst.

## 2. Quelle neu einlesen
- **Deck:** Editor-Link aus `notizen/yugioh-links.md` per Opera einlesen. Einen neuen Tab öffnen; bestehende Editor-Tabs nur lesen, nie neu laden (ungespeicherte Änderungen). Karten-IDs aus den Bild-URLs, Aufteilung Main/Extra/Side nach den Zählern im Kopf, Namen über `db.ygoprodeck.com/api/v7/cardinfo.php?id=`. Fällt Opera aus: gespeicherte Liste nehmen und das sagen.
- **Cardmarket-Suchliste** (`notizen/cardmarket-suchliste.md`): offene Suchen per Opera prüfen (Sprache 3 = Deutsch, minCondition beachten). Nichts kaufen, nichts einloggen, keine Wants ändern.
- **Combo-Simulator:** Regel aus `notizen/yugioh-links.md` befolgen (alle Listen neu einlesen, `tools/build.py`, neu veröffentlichen).
- Anderes Thema: die passende Datei in `notizen/` bzw. das Projekt neu lesen.

## 3. Abgleichen und prüfen
- Mit der gespeicherten Datei vergleichen: neue Karten, entfernte Karten, geänderte Anzahlen (Main, Extra, Side).
- Texte neuer Karten nachschlagen, nie aus dem Gedächtnis. OPT beachten.
- Banlist nach Skill eval-duel, Abschnitt 0a (Ausnahme: neue OCG-Karten nicht prüfen).

## 4. Speichern
- Gespeicherte Datei auf den neuen Stand bringen, mit Datum. Offene Entscheidungen und Diskussionspunkte dort behalten bzw. als erledigt markieren.
- Ist das Deck im Combo-Simulator, die Simulator-Regel anwenden.

## 5. Verinnerlichen
- Die Themendatei danach komplett lesen, dazu die zugehörigen Kartentext-Dateien (siehe Tabelle in `notizen/yugioh-links.md`). Ab jetzt mit diesem Stand arbeiten, nicht mit älteren Annahmen aus dem Gespräch.

## 6. Antwort
- Thema und Quelle (Nexus neu eingelesen oder gespeicherte Liste).
- Änderungen seit dem letzten Stand (Tabelle, nur wenn es welche gibt).
- Aktueller Stand in 2–4 Zeilen (z. B. Main/Extra/Side-Zahlen).
- Offene Punkte.
