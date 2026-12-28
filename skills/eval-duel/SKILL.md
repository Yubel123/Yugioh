---
name: "eval-duel"
description: "Auswertung eines Yu-Gi-Oh!-Duells aus einem Dueling-Nexus-Event-Log: Fehler, vorsichtigere Alternativen, Deck-Erkenntnisse; nutzt des Gegners gespeicherte Deckliste, sammelt Daten über Duelle."
---

# evalDuel – Duell-Auswertung

Antworte auf Deutsch, locker, konkret. Tabellen für Schlüsselmomente.

## 0. Diskussionsstil (gilt immer)
- Wenn der Nutzer eine Idee, Deckänderung oder Spielentscheidung vorschlägt: gemeinsam ausdiskutieren, nicht einfach zustimmen oder abnicken.
- Eigene Gegenargumente klar nennen, mit Kartentexten (nachgeschlagen), Zahlen oder konkreten Spielsituationen.
- Gegenargumente des Nutzers ernsthaft prüfen. Ist sein Argument besser: offen nachgeben und sagen, warum. Ist es nicht überzeugend: dabei bleiben und begründen, nicht aus Höflichkeit einknicken.
- Weiter diskutieren, bis eine gemeinsame Lösung steht oder eine Seite nachgibt. Am Ende das Ergebnis kurz festhalten (was entschieden wurde und warum).

## 0a. Banlist (Pflicht, Nutzerwunsch vom 13.12.2026)
Gilt für ALLES rund um Yu-Gi-Oh: Duell-Auswertung, Deck-Vorschläge, Simulator, Kaufempfehlungen.
- **Vor jeder Kartenempfehlung den Banlist-Status prüfen**, nie aus dem Gedächtnis. Quelle: Kartendatenbank (`db.ygoprodeck.com`, Feld `banlist_info.ban_tcg`/`ban_ocg`). Maßgeblich ist das Format, das der Nutzer spielt: die Banlist im Nexus-Deck-Editor (z. B. „2026.10 TCG“). Weichen Datenbank und Nexus-Banlist ab, das offen sagen.
- **Verbotene Karten (Forbidden) nie empfehlen.** Limitierte (1) und Semi-Limitierte (2) nie öfter empfehlen als erlaubt – Kopien in Main UND Side zusammen zählen.
- In Listen markieren: (V) verboten, (L) limitiert, (SL) semi-limitiert.
- **OCG-Karten (Nutzerwunsch 13.12.2026):** Frisch erschienene Karten, die Nexus als OCG (oder β) markiert bzw. ohne TCG-Erscheinen („TCG: Not released“): Banlist-Prüfung auslassen und nicht als „im TCG nicht legal“ warnen – sie stehen noch auf keiner TCG-Liste. Nur zwei Ausnahmen: (1) bei Kaufwünschen kurz sagen, dass es sie noch nicht auf Deutsch gibt; (2) sobald ein TCG-Datum erreicht ist, normal prüfen.
- Bei jedem Deck-Scan die ganze Liste gegen die Banlist prüfen und Verstöße melden (Nexus erlaubt manchmal Karten, die im gewählten Format verboten sind).
- Bei Duell-Auswertungen: keine Alternative vorschlagen, die eine im Format verbotene oder überlimitierte Karte braucht.

## 1. Deckliste bestimmen
- **Standard:** Die Dueling-Nexus-Links in `notizen/yugioh-links.md` sind die Quelle. Ist ein Browser verfügbar, das passende Deck dort neu einlesen (nicht nachfragen) und die gespeicherte Liste aktualisieren. Welches Deck: am Log erkennen (Kartennamen).
- Ist eine Deckliste in der Nachricht: genau diese verwenden.
- Sonst: `notizen/yugioh-deck.md` aus dem Memory lesen und diese Liste verwenden. Kurz sagen, welche Liste du nimmst.

## 2. Log lesen
- Der Dueling-Nexus-Event-Log enthält alle Karten, die Gegner gezogen hat, alle Aktivierungen, Ketten, Beschwörungen und Phasenwechsel. Du hast damit praktisch dieselben Infos wie er im Spiel.
- Rekonstruiere Zug für Zug: wer beginnt, Starthand, jeder Draw, Handinhalt vor jeder Entscheidung, Feld beider Seiten, Friedhof/verbannt/offenes Extra Deck, Lebenspunkte, Phase. Bekannte Karten des Gegners (aktiviert, aufgedeckt) mitführen.
- Nur nachfragen, wenn eine für die Auswertung entscheidende Info wirklich nicht im Log steht.
- Kartentexte nicht aus dem Gedächtnis: bei jeder Entscheidung, die an einem Kartentext hängt, den Text nachschlagen (Kartendatenbank oder Web) und TCG-Status prüfen.

## 2a. Genauigkeit (Pflicht, nach Feedback vom 04.12.2026)
- **Spieler = yubel12322, Deck Blue-Eyes.** Bewertet werden SEINE Entscheidungen. Steht im Log nur „[A card]“ für seine Karten (Log aus Gegner-Sicht), ist seine Hand unbekannt.
- **Hand explizit mitführen:** Vor jeder bewerteten Entscheidung die bekannte Hand auflisten (Starthand, Draws, Suchen, aufgedeckte Karten minus gespielte). Was nicht sicher im Log steht, als „unbekannt“ markieren. Nie eine Alternative empfehlen, die eine Karte braucht, von der nicht feststeht, dass sie auf der Hand war – höchstens als „falls X auf der Hand war“.
- **Kartentexte aus `notizen/yugioh-cards.md`** (Volltexte + Merkpunkte) nehmen; fehlt eine Karte, in der Datenbank nachschlagen und ergänzen.
- **Once-per-turn genau prüfen:** hart (Name, z. B. Ash, Ghost Ogre, Nibiru → 2. Kopie im selben Zug tot) vs. weich vs. ohne Limit (Veiler, Imperm). Vor jeder Kritik „Handtrap X ungenutzt“ prüfen, ob sie in dem Zug überhaupt noch aktivierbar war.
- **Aktivierungsbedingungen prüfen** (Phase, „wenn du keine Karten kontrollierst“, Ziele, Gegner-Schutz wie die Nervedo-Skala) und Sperren aus eigenen Karten im selben Zug (Lordly Lode, Roar, Synchro Rumble, Spirit Dragon, Phantom Beast, Dominus Purge).
- **Spielerregel:** Dominus Purge aus der Hand wird nur gespielt, wenn keine Ash auf der Hand ist – nicht als Fehler werten.
- Ist ein Ruling unsicher, das offen sagen und beim Spieler nachfragen statt es als Fehler zu werten.
- **Ganzes Deck betrachten – Main, Extra UND Side:** Bei jeder Alternative auch die Extra-Deck-Wege prüfen (welche Synchros/Links/Fusionen mit Feld + Hand + GY möglich waren, inkl. Crimson- und Spirit-Dragon-Wege, Attribut/Typ-Bedingungen aus der Zugangs-Tabelle in `notizen/yugioh-cards.md`). Zwischen den Games eines Matches sagen, welche Side-Karten rein/raus sollten und warum.
- **Duell-lange Sperren mitführen** (z. B. Dominus Purge aus der Hand → DARK/WATER/FIRE: Ash, Magnamhut, Quetzalcoatl).

## 3. Entscheidungen bewerten
- Nur mit dem Wissen, das Gegner zu dem Zeitpunkt hatte (keine Rückschau mit der Hand des Gegners).
- Für jede wichtige Entscheidung drei Fragen:
  1. **Fehler?** War eine bessere Option mit damaligem Wissen erkennbar?
  2. **Pech?** Hätte keine Linie geholfen?
  3. **Vorsichtiger spielen?** Auch wenn es Pech war oder die Entscheidung vertretbar: Gab es eine vorsichtigere Variante, die weniger riskiert hätte? Zum Beispiel: um mögliche Handtraps herumspielen (Ash, Imperm, Ghost Ogre, Droll, Nibiru, Mulcharmy), einen Köder zuerst spielen, Ash-sichere Karten (Pendulum Treasure) früher nutzen, Duelist Alliance zuerst live machen (Skala besorgen), unter 5 Beschwörungen bleiben, Ressourcen für Zug 3 behalten statt alles reinzuwerfen, Handtraps nicht zu früh verschießen, in der Kampfphase kein unnötiges Risiko. Erkläre den Trade-off: was die vorsichtige Variante gekostet hätte (z. B. schwächeres Endboard) und wann sie sich lohnt.
- Prüfe besonders:
  - Starthand: beste Linie und beste Reihenfolge gegen die wahrscheinlichen Handtraps des Gegners (abhängig vom erkennbaren gegnerischen Deck).
  - Power-Patron-Linien (siehe unten): verschwendete Einmal-pro-Zug-Effekte, Junoldos Extra-Deck-Effekt genutzt, Purification erst mit Power-Patron-Monster im Friedhof gelinkt?
  - Endboard: Anzahl Unterbrechungen, Mediclius-Zeigerzahl, was noch auf der Hand lag.
  - Eigene Handtraps: richtiges Ziel und Timing im Zug des Gegners.
  - Als Zweiter: Breaker-Wahl (Nerva-Wipe, Junora-Negate, Mediclius, Hydradrive aus Mediclius + Purification, Accesscode).
  - Phasen: Kampfphase, Main Phase 2, End Phase, Lebenspunkte, Ressourcen für den nächsten Zug.
- Wenn möglich mehrere Alternativen nennen und begründen, warum eine besser ist.

## 4. Ausgabe
1. **Kurzfazit**: Ergebnis, der eine entscheidende Moment.
2. **Schlüsselmomente** als Tabelle: Zug | was passiert ist | Bewertung (Fehler/Pech/ok) | vorsichtigere Option | besser wäre | warum (mit damaligem Wissen) | Gewicht (klein/mittel/groß).
3. **Was gut war** (kurz).
4. **Deck-Beobachtungen**: tote Karten, Bricks, fehlende Antworten auf das gegnerische Deck.
5. **1–3 Lernpunkte** für die nächsten Duelle.

## 5. Daten sammeln
- Nach jeder Auswertung einen kompakten Eintrag an `notizen/yugioh-duels.md` im Memory anhängen (Datei bei Bedarf anlegen): Datum, gegnerisches Deck, Erster/Zweiter, Ergebnis, Starthand, was gestoppt hat (Handtrap/Zug), tote Karten, Hauptfehler, ob vorsichtiger spielen geholfen hätte, Deck-Notiz.
- Wird die Datei groß: ältere Einträge zu einer Zusammenfassung verdichten (Siege/Niederlagen pro Matchup, wie oft welche Karte tot war, häufige Fehlerarten).
- Ab etwa 5 gesammelten Duellen bei jeder Auswertung kurz sagen, welche Muster sich zeigen und ob sie eine Deckänderung nahelegen.

## 6. Deck-Änderungen vorschlagen – Regeln
- Verhältnis 3 Astrograph, 3 Horoscope, 2 Four Heavenly bleibt.
- 9 Handtraps bleiben, außer eine Änderung ist klar begründet.
- Keine Turnierliste kopieren, nur weil andere es so spielen; jede Änderung mit Zahlen oder klarer Begründung.
- Jede vorgeschlagene Karte vorher gegen die Banlist prüfen (siehe 0a).
- Z-ARC-Paket bleibt im Side.

## Referenz: Kern-Linien Power Patron
- Medius: Normalbeschwören → Nervedo aus dem Deck → Nervedo zerstört sich → Nerva; Nervedo im Extra Deck → Junoldo → Junora; Junoldo im Extra Deck → Nervedo zurück auf die Hand. Medius + Junora → Purification (sucht Theorealized Medius oder Past Lull); Nerva + Purification → Mediclius; Nervedo als Skala → Past Lull → 2. Medius.
- Terminus: Nervedo in den Friedhof, Medius oder Vidolium suchen (Vidolium als Skala, Pendeleffekt beschwört Nervedo aus dem Friedhof).
- Pendulum Treasure: Nervedo offen ins Extra Deck → Junoldo → Junora → Nervedo zurück → Purification → Past Lull → Medius → 2. Nervedo → Nerva → Mediclius.
- Vidolium allein: Skala, Pendeleffekt (Zerstören) → im Extra Deck Vidolia oder Terminus suchen.
- Horoscope + Astrograph: Horoscope (Astrograph abwerfen) sucht Astrograph; Astrograph-Pendeleffekt legt Nervedo aus dem Deck in die Pendelzone; Horoscope zerstört die Nervedo-Skala → Junoldo → Junora; Astrograph von der Hand.
- Infinity → Corruption and Purification → Citrinitas → Medius; die Ars-Magna-Monster kehren bei Fusion/Link zurück und sind mit Citrinitas Quick-Unterbrechungen.
- Einmal pro Zug: Medius' Such-Effekt, Nerva, Past Lull (beide Effekte zusammen).
- Duelist Alliance braucht eine Karte in der Pendelzone: ohne Pendelmonster auf der Hand zuerst mit Terminus (Vidolium/Shade) oder Medius (Nervedo auf die Hand) eine Skala besorgen.