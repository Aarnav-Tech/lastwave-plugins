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
- `CREATING-PLUGINS.md` — The full guide: every plugin type, CSS tokens, `data-lw` hooks, theme scripts and the `LastWave` API, visualisers, widgets, local testing and submitting.

## Submitting a Community Plugin

See [CREATING-PLUGINS.md](./CREATING-PLUGINS.md) for the `manifest.json` schema, preview guidelines (up to 10 `16:10` screenshots, optional but recommended), and how to open a pull request linking your pinned GitHub commit (`source: "external"`).
