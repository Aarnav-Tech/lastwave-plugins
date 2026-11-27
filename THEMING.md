# LastWave Theming & Plugin Guide (`apiVersion: 1`)

LastWave supports **4 plugin types**: `palette`, `theme`, `snippet`, and `widget`.

---

## 1. `manifest.json` Schema

Every plugin folder must contain a `manifest.json` file:

```json
{
  "id": "my-plugin-id",
  "name": "My Plugin Name",
  "type": "palette",
  "version": "1.0.0",
  "apiVersion": 1,
  "minAppVersion": "3.0.0",
  "author": "your-github-handle",
  "description": "Short description shown in the Marketplace.",
  "entry": "colors.json"
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `id` | Yes | Unique lowercase slug (`a-z`, `0-9`, `-`) |
| `name` | Yes | Display title |
| `type` | Yes | One of `"palette"`, `"theme"`, `"snippet"`, `"widget"` |
| `version` | Yes | SemVer string (e.g. `"1.0.0"`) |
| `apiVersion` | Yes | Must be `1` |
| `minAppVersion` | Yes | Minimum compatible LastWave version |
| `author` | Yes | Author handle or name |
| `description` | Yes | One-line summary |
| `entry` | Yes | `colors.json` (palette), `theme.css` (theme), `snippet.css` (snippet), or `widget.js` (widget) |

---

## 2. CSS Design Tokens (`--lw-*`)

Palettes (`colors.json`) and Themes (`theme.css`) override these stable CSS variables on `:root`:

- **Surfaces & Backgrounds:**
  - `--lw-bg`: Main canvas background
  - `--lw-bg-deep`: Deep shell/titlebar background
  - `--lw-bg-base`: Alias for `--lw-bg`
  - `--lw-surface`: Card / container surface
  - `--lw-surface-raised`: Elevated popover / menu surface
  - `--lw-bg-elevated`: Alias for `--lw-surface-raised` (recommended fallback target)
  - `--lw-surface-overlay`: Hover / pill / badge overlay
  - `--lw-panel-translucent`: Right-hand drawer surface
  - `--lw-dock-translucent`: Bottom player bar surface
  - `--lw-rail-translucent`: Left sidebar surface
- **Borders & Dividers:**
  - `--lw-outline`: Standard 1px control border
  - `--lw-outline-soft`: Subtle card border
  - `--lw-divider`: Hairline section divider
- **Typography & Accents:**
  - `--lw-text-primary`: Primary text
  - `--lw-text-secondary`: Secondary artist / metadata text
  - `--lw-text-tertiary`: Muted captions / timestamps
  - `--lw-accent`: Primary interactive accent
  - `--lw-on-accent`: Contrast text on `--lw-accent`
  - `--lw-focus-ring`: Keyboard focus outline
  - `--lw-font-family`: Primary UI font stack
- **State & Shadows:**
  - `--lw-wash-hover`, `--lw-wash-pressed`
  - `--lw-success`, `--lw-warn`, `--lw-danger`
  - `--lw-shadow-lift`, `--lw-shadow-artwork`, `--lw-shadow-panel`, `--lw-shadow-flyout`, `--lw-shadow-transport`

When writing Themes or Snippets, use fallback chains for newer tokens so older palettes never break:

```css
background: var(--lw-surface-raised, var(--lw-bg-elevated, #1e1e1e));
```

---

## 3. Semantic DOM Hooks (`data-lw` / `data-lw-slot`)

- `data-lw="app-shell"` — Root window container
- `data-lw="title-bar"` — Custom top titlebar & search bar
- `data-lw="sidebar"` — Left navigation rail
- `data-lw="sidebar-item"` (`data-active="true|false"`) — Navigation row
- `data-lw="main-stage"` — Scrollable page viewport
- `data-lw="hero-header"` — Page hero header
- `data-lw="shelf"` — Horizontal / grid shelf section
- `data-lw="track-table"` — Track table container
- `data-lw="track-row"` (`data-active="true|false"`) — Individual track row
- `data-lw="artwork"` — Cover art container
- `data-lw="player-bar"` — Bottom playback dock
- `data-lw="player-controls"` — Transport buttons block
- `data-lw="player-seekbar"` — Playback seekbar
- `data-lw="now-playing"` — Full Now Playing stage
- `data-lw="lyrics-view"` / `data-lw="lyrics-line"` (`data-active="true|false"`) — Synced karaoke lyrics
- `data-lw="queue-panel"` / `data-lw="equalizer-panel"` / `data-lw="canvas-panel"` — Right-hand panels
- `data-lw="settings-page"` — Settings view
- `data-lw-slot="widgets"` — Sandboxed widget mount slot

---

## 4. Sandboxed Widget API (`window.LastWave`)

Widgets execute inside an isolated `<iframe sandbox="allow-scripts">` (no `allow-same-origin`, no access to the main DOM or Tauri IPC). Playback updates arrive read-only over `postMessage` and populate `window.LastWave`:

```js
const lw = window.LastWave;

// Read-only properties:
lw.currentTrack; // { id, title, artist, album, artworkUrl, accentColor, codec, bitDepth, sampleRateHz, durationSec } | null
lw.isPlaying;    // boolean
lw.positionMs;   // number
lw.durationMs;   // number

// Subscriptions (returns an unsubscribe function):
const offTrack = lw.on('trackChange', (snapshot) => {
  console.log(snapshot.currentTrack?.title);
});
const offProgress = lw.on('progress', (snapshot) => {
  console.log(snapshot.positionMs, snapshot.durationMs);
});
```
