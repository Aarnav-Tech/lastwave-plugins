# LastWave Plugins & Themes Registry

Official hybrid dual-source plugin marketplace for **LastWave Desktop** (`apiVersion: 1`).

Supports **4 mod types** only (no keymaps):
- **Palettes** (`colors.json`) — Color tokens (`--lw-*`)
- **Themes** (`theme.css` + optional `theme.js`) — Full surface & layout styling, custom shell/Now Playing/Player Bar views, custom routes, and SVG icon packs (`window.LastWave`)
- **Snippets** (`snippet.css`) — Targeted CSS enhancements using `data-lw-*` hooks
- **Widgets** (`widget.js`) — Read-only playback telemetry cards isolated inside sandboxed `<iframe>` containers

## Repository Layout

- `palettes/`, `themes/`, `snippets/`, `widgets/` — First-party (`source: "official"`) plugins maintained in this repository.
- `registry.json` — Unified index supporting both `official` in-repo entries and `external` community repositories pinned to exact 40-character git commit SHAs.
- `THEMING.md` — Stable CSS token reference, semantic `data-lw-*` selectors, widget API docs, and submission guide.

## Submitting a Community Plugin

See [THEMING.md](./THEMING.md) for the `manifest.json` schema, preview guidelines (up to 10 `16:10` screenshots), and instructions for opening a pull request linking your pinned GitHub commit (`source: "external"`).
