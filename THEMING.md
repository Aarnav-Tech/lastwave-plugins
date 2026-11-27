# LastWave Theming & Plugin Guide (`apiVersion: 1`)

LastWave Desktop supports **4 plugin types**: `palette`, `theme`, `snippet`, and `widget` (keymaps are intentionally unsupported).

---

## 1. `manifest.json` Schema

Every plugin folder must include a `manifest.json` file:

```json
{
  "id": "my-plugin-id",
  "name": "My Plugin Name",
  "type": "palette",
  "version": "1.0.0",
  "apiVersion": 1,
  "minAppVersion": "3.0.0",
  "author": {
    "name": "Your Name",
    "github": "your-github-handle"
  },
  "description": "Concise 1-line summary shown in Store cards.",
  "tags": ["dark", "minimal"],
  "previews": ["previews/1.png"],
  "updatedAt": "2026-11-27",
  "entry": "colors.json"
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `id` | Yes | Unique kebab-case slug (`a-z`, `0-9`, `-`) |
| `name` | Yes | Display title |
| `type` | Yes | `"palette"`, `"theme"`, `"snippet"`, or `"widget"` |
| `version` | Yes | SemVer string (`"1.0.0"`) |
| `apiVersion` | Yes | Must be `1` |
| `minAppVersion` | No | Minimum compatible LastWave version |
| `author` | Yes | `{ "name": string, "github": string }` |
| `description` | Yes | Concise 1-line summary for Store grid cards |
| `tags` | No | Array of lowercase filter tags |
| `previews` | Recommended | `1` to `10` relative image paths (`16:10` aspect ratio recommended, max `10`). Legacy single `"preview"` strings are normalized automatically. |
| `updatedAt` | No | ISO date `"YYYY-MM-DD"` |
| `featured` | No | Registry-only `boolean` highlighting the plugin in the Discover Hero Spotlight |
| `staffPick` | No | Registry-only `boolean` granting a Staff Pick badge and ranking boost |
| `stars` | No | Registry-only integer synced daily by `.github/workflows/sync-stats.yml` |
| `entry` | Yes | `colors.json` (palette), `theme.css` (theme), `snippet.css` (snippet), or `widget.js` (widget) |

---

## 2. CSS Design Tokens (`--lw-*`)

Palettes (`colors.json`) and Themes (`theme.css`) override these stable CSS variables on `:root`:

- **Surfaces & Backgrounds:**
  - `--lw-bg`: Main canvas background
  - `--lw-bg-deep`: Deep shell and titlebar background
  - `--lw-bg-base`: Alias for `--lw-bg`
  - `--lw-surface`: Card / container surface
  - `--lw-surface-raised`: Elevated popover / dialog surface
  - `--lw-bg-elevated`: Alias for `--lw-surface-raised`
  - `--lw-surface-overlay`: Hover / pill / badge overlay
  - `--lw-panel-translucent`: Right drawer surface
  - `--lw-dock-translucent`: Bottom player bar surface
  - `--lw-rail-translucent`: Left sidebar rail surface
- **Borders & Dividers:**
  - `--lw-outline`: Standard 1px control border
  - `--lw-outline-soft`: Subtle container border
  - `--lw-divider`: Hairline section divider
- **Typography & Accents:**
  - `--lw-text-primary`: Primary foreground text
  - `--lw-text-secondary`: Secondary artist / metadata text
  - `--lw-text-tertiary`: Muted captions / timestamps
  - `--lw-accent`: Primary interactive accent
  - `--lw-on-accent`: Contrast foreground text on `--lw-accent`
  - `--lw-focus-ring`: Keyboard focus ring
  - `--lw-font-family`: Primary UI font stack
- **State & Shadows:**
  - `--lw-wash-hover`, `--lw-wash-pressed`
  - `--lw-success`, `--lw-warn`, `--lw-danger`
  - `--lw-shadow-lift`, `--lw-shadow-artwork`, `--lw-shadow-panel`, `--lw-shadow-flyout`, `--lw-shadow-transport`

Always use fallback chains so older themes or palettes never break when new UI tokens ship:

```css
background: var(--lw-surface-raised, var(--lw-bg-elevated, #1e1e1e));
```

---

## 3. Semantic DOM Hooks (`data-lw` / `data-lw-slot`)

- `data-lw="app-shell"` — Root window container
- `data-lw="title-bar"` — Custom titlebar and search bar
- `data-lw="sidebar"` — Left navigation rail
- `data-lw="sidebar-item"` (`data-active="true|false"`) — Sidebar navigation item
- `data-lw="main-stage"` — Main scrollable viewport
- `data-lw="hero-header"` — Page hero header
- `data-lw="shelf"` — Content shelf section
- `data-lw="track-table"` — Track table container
- `data-lw="track-row"` (`data-active="true|false"`) — Individual track row
- `data-lw="artwork"` — Artwork container
- `data-lw="player-bar"` — Bottom player dock
- `data-lw="player-controls"` — Transport buttons group
- `data-lw="player-seekbar"` — Playback progress bar
- `data-lw="now-playing"` — Now Playing view
- `data-lw="lyrics-view"` / `data-lw="lyrics-line"` (`data-active="true|false"`) — Karaoke lyrics view
- `data-lw="queue-panel"` / `data-lw="equalizer-panel"` / `data-lw="canvas-panel"` — Side drawers
- `data-lw="settings-page"` — Settings screen
- `data-lw="plugin-store-header"` / `data-lw="plugin-store-card"` / `data-lw="plugin-detail-view"` — Storefront views
- `data-lw-slot="widgets"` — Mount slot for sandboxed widget iframes

---

## 4. Sandboxed Widget API (`window.LastWave`)

`widget.js` executes inside `<iframe sandbox="allow-scripts">` (without `allow-same-origin`). The parent DOM and Tauri IPC APIs are unreachable. Read-only playback state is pushed over `postMessage` and exposed via `window.LastWave`:

- `window.LastWave.currentTrack`: `{ id, title, artist, album, artworkUrl, accentColor, codec, bitDepth, sampleRateHz, durationSec } | null`
- `window.LastWave.isPlaying`: `boolean`
- `window.LastWave.positionMs`: `number`
- `window.LastWave.durationMs`: `number`
- `window.LastWave.on(event, fn)`: subscribes to `'trackChange'` or `'progress'` and returns an unsubscribe function.
- `window.LastWave.off(event, fn)`: unsubscribes a listener.

Mount your UI inside `#lw-widget-root`.

---

## 5. Previews & Submitting Community Plugins (`source: "external"`)

Community authors keep full ownership of their repository while linking a pinned commit into `registry.json`:

1. Create a public GitHub repo containing `manifest.json`, your entry file (`colors.json`, `theme.css`, `snippet.css`, or `widget.js`), an optional `README.md`, and `1` to `10` screenshots in `previews/` (`16:10` aspect ratio recommended, e.g. `1280x800` or `800x500`).
2. Copy the **40-character commit SHA** of the release commit you want indexed (never a mutable branch name like `main`).
3. Fork `Clash-Projects/lastwave-plugins` and add an entry to `registry.json`:

```json
{
  "id": "your-mod-slug",
  "name": "Your Mod Title",
  "type": "theme",
  "source": "external",
  "version": "1.0.0",
  "apiVersion": 1,
  "author": {
    "name": "Your Name",
    "github": "your-github-handle"
  },
  "description": "Concise 1-line summary for store grid cards.",
  "tags": ["dark", "compact"],
  "previews": ["previews/1.png", "previews/2.png"],
  "updatedAt": "2026-11-27",
  "repo": "your-github-handle/lastwave-your-mod",
  "commit": "0123456789abcdef0123456789abcdef01234567",
  "subpath": ""
}
```

4. Open a Pull Request. The `.github/workflows/validate-pr.yml` workflow verifies the schema, commit SHA, remote `manifest.json`, `apiVersion === 1`, and preview count automatically.
