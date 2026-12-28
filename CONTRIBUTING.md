# Contributing

Thanks for helping! The goal of this project is a free, open Yu-Gi-Oh! combo simulator, card database and combo guide for beginners and competitive players.

## Ways to help

- **Report a wrong ruling or card effect:** open an issue with the "Card effect / ruling bug" template. Please include the card name, the exact card text, and what the simulator did vs. what should happen.
- **Request a deck or card:** use the "Deck or card request" template.
- **Share a combo:** describe the starting hand and each step; ideally link a source (ruling, video, tournament list).
- **Code:** fix bugs in the rules engine, add card effects, or improve the interface.

## Working on the simulator

```bash
cd combo-simulator
python3 tools/build.py   # rebuilds cards.json, decks.json and img/ from tools/nexus_scan.json
```

Then open `combo-simulator/index.html` in a browser (via a local web server, e.g. `python3 -m http.server`).

- Card effects live in the `EFFECTS` table in `combo-simulator/index.html`.
- Always use the **official card text** (e.g. from the YGOPRODeck database), never memory. Respect once-per-turn clauses.
- Cards not yet in the database (new OCG releases) go into `combo-simulator/tools/manual_cards.json`.
- Do not commit build output (`cards.json`, `decks.json`, `img/`); it is ignored on purpose.

## Pull requests

1. Fork the repository and create a branch.
2. Keep changes focused: one deck, mechanic or bug per pull request.
3. Describe how you tested it (which hand / which line you played through).
4. Do not commit personal data, private deck-editor links, API keys or card artwork.

Notes and discussions in this repository are partly in German; English or German issues and pull requests are both welcome.

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE) and that you follow the [Code of Conduct](CODE_OF_CONDUCT.md).
