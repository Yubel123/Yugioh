# Dueling Nexus – Standard-Links (Spieler yubel12322)
Deckliste immer zuerst hier per Browser (Opera) neu einlesen, nicht nachfragen. Fällt der Browser aus: gespeicherte Liste verwenden und das kurz sagen.
**Ablage (28.12.2026):** Hauptablage ist das GitHub-Repo Yubel123/Yugioh (öffentlich, Einstieg LIES-MICH-ZUERST.md). Die echten Editor-Links und die Duell-Daten gegen den Gegner stehen nur privat in `/areas/yugioh-links.md` bzw. `/areas/yugioh-duels.md` (Cloud-Gedächtnis), nie im Repo.
**Banlist immer prüfen** (Nutzerwunsch 13.12.2026): jede Empfehlung und jeden Scan gegen die Banlist des Nexus-Formats (z. B. „2026.10 TCG“) und `ban_tcg` aus der Kartendatenbank prüfen; verbotene Karten nie empfehlen, Limits über Main+Side zählen, neue OCG-Karten (Nexus-Markierung OCG/β, noch kein TCG-Release) von der Banlist-Prüfung ausnehmen, nur bei Kaufwünschen „noch nicht auf Deutsch“ sagen. Details: Skill eval-duel, Abschnitt 0a.

| Deck | Editor-Link | Gespeicherte Liste |
|---|---|---|
| Blue-Eyes | (Nexus-Editor-Link, privat) | notizen/yugioh-deck.md |
| Shaddoll | (Nexus-Editor-Link, privat) | notizen/shaddoll-deck.md (Texte: notizen/shaddoll-cards.md) |
| Shaddoll Infernoid | (Nexus-Editor-Link, privat) | notizen/infernoid-shaddoll-deck.md |
| Phantom Knights | (Nexus-Editor-Link, privat) | notizen/phantom-knights-deck.md (Texte: notizen/phantom-knights-cards.md) |
| Slifer Rolad (im Aufbau; zwischenzeitlich „Slifer Sun God Deck“) | (Nexus-Editor-Link, privat) | notizen/slifer-deck.md |
| Ashtra (aus YouTube-Short, 29.12.2026) | (noch nicht auf Nexus gespeichert; Import über `decks/ashtra.ydk`) | notizen/ashtra-deck.md |

Auslesen: Seite öffnen, Karten-IDs aus den Bild-URLs (`card-images/common/<id>.jpg`) in Reihenfolge lesen, Zählung „Main/Extra/Side [n]“ zum Aufteilen, Namen über db.ygoprodeck.com (`cardinfo.php?id=`); unbekannte IDs sind meist Alternativ-Artworks → id-1 probieren oder Kartenbild ansehen.

## Combo-Simulator: Regel bei jeder Aktualisierung (Nutzerwunsch 08.12.2026)
Bei **jedem** Update des Simulators (https://claude.ai/artifact/6AXkGgrPxJYFV7ah6ZQSkH) **alle** Editor-Links oben per Opera neu einlesen (neue Tabs, bestehende nicht neu laden), IDs in `combo-simulator/tools/nexus_scan.json` eintragen, `python3 tools/build.py` ausführen (baut decks.json, cards.json, img/ neu und zeigt die Änderungen) und geänderte Listen hier in /areas nachziehen. Neue Decks im Simulator brauchen außerdem EFFECTS-Einträge in index.html. Decks im Simulator: Blue-Eyes, Shaddoll, Infernoid, Phantom Knights, Slifer Rolad (seit 13.12.2026), Ashtra (seit 29.12.2026, Quelle bis zum Nexus-Link: `decks/ashtra.ydk`). Karten ohne ygoprodeck-Eintrag (neue OCG) in `tools/manual_cards.json`.
