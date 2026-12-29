# Yugioh – Combo Simulator & Card Knowledge Base

An open-source **Yu-Gi-Oh! combo simulator** with a rules engine, plus deck notes and card knowledge. The goal is a free tool for **beginners and competitive players**: a searchable database of all 20,000+ cards, a simulator that understands each card's effect, and guided, rules-checked combo routes.

> Early stage (started December 2026). Notes and discussions are mostly in German.

## What works today

- Browser-based combo simulator with **7 complete decks** (Blue-Eyes, Shaddoll, Shaddoll Infernoid, Phantom Knights, Slifer Rolad, Ashtra, Ashtra budget build; 208 unique cards)
- Rules engine: once-per-turn limits, summoning locks, tribute weights, Ritual / Fusion / Synchro / Xyz / Link summons, tokens, quick effects
- Play a starting hand step by step, save combos, replay them; illegal lines are flagged
- Card data built automatically from deck lists via the public [YGOPRODeck API](https://ygoprodeck.com/api-guide/)

## Roadmap

1. Card database covering the full card pool, with effects in a machine-readable format
2. More mechanics: Pendulum, multi-link chains, opponent-turn interaction, "properly summoned" checks
3. Combo guide: verified step-by-step routes per archetype, explained for beginners
4. English + German interface and a public hosted version

## Repository layout

| Path | Content |
|---|---|
| [`combo-simulator/`](combo-simulator/) | Simulator source (`index.html`, `tools/build.py`) |
| [`notizen/`](notizen/) | Deck notes, card texts, purchase list (German) |
| [`skills/`](skills/) | Claude Code skills used for deck updates and duel analysis |
| [`LIES-MICH-ZUERST.md`](LIES-MICH-ZUERST.md) | Current state and working rules (German) |
| [`gespraech.md`](gespraech.md) | Development log (German) |

## Build

```bash
cd combo-simulator
python3 tools/build.py        # fetches card data and images (not committed)
python3 -m http.server 8000   # then open http://localhost:8000
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: [SECURITY.md](SECURITY.md).

## License

Code and notes: [MIT](LICENSE). Yu-Gi-Oh! card names, texts, artwork and trademarks belong to Konami; this project is not affiliated with or endorsed by Konami.
