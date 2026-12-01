# LastWave Theming & Plugin Guide (`apiVersion: 1`)

LastWave Desktop supports **4 plugin types**: `palette`, `theme`, `snippet`, and `widget` (keymaps are intentionally unsupported).
Themes can optionally pair `theme.css` with a **`script` (`theme.js`)** to build custom Player Bars, Now Playing views, Title Bars, Sidebars, Custom App pages, Icon Packs, and live audio spectrum visualizers via `window.LastWave`.

---

## 1. `manifest.json` Schema

Every plugin folder must include a `manifest.json` file:

```json
{
  "id": "my-plugin-id",
  "name": "My Plugin Name",
  "type": "theme",
  "version": "1.0.0",
  "apiVersion": 1,
  "minAppVersion": "2.6.0",
  "author": {
    "name": "Your Name",
    "github": "your-github-handle"
  },
  "description": "Concise 1-line summary shown in Store cards.",
  "tags": ["dark", "minimal"],
  "previews": ["previews/1.png"],
  "updatedAt": "2026-11-28",
  "entry": "theme.css",
  "script": "theme.js"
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
| `swatch` | No | Optional `[bg, surface, accent]` hex triple shown in Store cards when no preview image is provided |
| `updatedAt` | No | ISO date `"YYYY-MM-DD"` |
| `entry` | Yes | `colors.json` (palette), `theme.css` (theme), `snippet.css` (snippet), or `widget.js` (widget) |
| `script` | No | Optional JS module (`theme.js`) for `theme` plugins. Exports `activate(api, pluginId)` / `deactivate()` or runs against `window.LastWave`. |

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
  - `--lw-accent-subtle`: Translucent accent wash
  - `--lw-focus-ring`: Keyboard focus ring
  - `--lw-font-family`: Primary UI font stack
  - `--lw-font-display`: Display / heading font stack
  - `--lw-ui-scale`: Global UI zoom factor (default `1`)
- **Shell Layout Metrics:**
  - `--lw-rail-collapsed`: Collapsed sidebar width (`60px`)
  - `--lw-rail-expanded`: Expanded sidebar width (`200px`)
  - `--lw-titlebar-h`: Titlebar height (`44px`)
  - `--lw-dock-h`: Player dock height (`68px`)
  - `--lw-track-row-h`: Track row height (`54px`)
  - `--lw-track-art`: Track row artwork size (`40px`)
  - `--lw-context-panel-w`: Right drawer width (`360px`)
- **State & Shadows:**
  - `--lw-wash-hover`, `--lw-wash-pressed`
  - `--lw-success`, `--lw-warn`, `--lw-danger`
  - `--lw-shadow-lift`, `--lw-shadow-artwork`, `--lw-shadow-panel`, `--lw-shadow-flyout`, `--lw-shadow-modal`, `--lw-shadow-transport`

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
- `data-lw="stats-page"` — Statistics screen (2.6+). Inside it:
  - `stats-card` (`data-card="listening-activity|top-tracks|…"`, the card title slugified) and `stats-tile` (`data-tile="time-listened|plays|…"`) with its big number `stats-tile-value`
  - `stats-rank` (`data-rank="1…n"`, `data-kind="track|artist|album"`) and its share bar `stats-rank-bar`
  - `stats-bar` (activity chart bar, `.empty` / `.selected`), `stats-heat-cell` (listening clock), `stats-cal-cell` (`data-level="0…4"`, past-year calendar)
  - `stats-persona` (`data-persona="night-owl|explorer|loyalist|…"`, `data-lead="true"` on the strongest trait) and its `stats-persona-meter`
- `data-lw="plugin-store-header"` / `data-lw="plugin-store-card"` / `data-lw="plugin-detail-view"` — Storefront views
- `data-lw="custom-app-view"` — Host container for mounted custom routes & shell overrides
- `data-lw-slot="widgets"` — Mount slot for sandboxed widget iframes

---

## 4. Theme Script API (`theme.js` & `window.LastWave`)

Themes can include `"script": "theme.js"` in `manifest.json` for full layout and component customization. Your script can export `activate(api, pluginId)` (returning a cleanup function, or exporting `deactivate()`):

```js
export function activate(api, pluginId) {
  const unsubTrack = api.events.on('trackChange', (track) => {
    // react to track changes
  });

  const unsubView = api.ui.registerNowPlayingView(
    {
      id: 'my-now-playing',
      mount(container) {
        container.innerHTML = `<div class="my-stage">...</div>`;
        return () => {
          container.innerHTML = '';
        };
      },
    },
    pluginId
  );

  return () => {
    unsubTrack();
    unsubView();
  };
}
```

### `window.LastWave` Reference

- **`player`:**
  - `play()`, `pause()`, `togglePlay()`, `next()`, `previous()`, `seek(sec)`
  - `setVolume(0..1)`, `getVolume()`, `toggleMute()`, `isMuted()`
  - `toggleShuffle()`, `getShuffle()`, `cycleRepeat()`, `getRepeat()`
  - `getCurrentTrack()`, `isPlaying()`, `isBuffering()`, `getQueue()`, `getPosition()`, `getDuration()`
  - `onSpectrum((frame) => void)` → subscribes to live audio FFT `{ bins: number[], rms: number }` (returns unsubscribe function)
- **`library`:** `isLiked(trackId)`, `toggleLike(track?)`
- **`nav`:** `navigate(path)`, `back()`, `getPath()`
- **`window`:** `toggleRail()`, `toggleMiniPlayer()`, `toggleRightPanel('queue' | 'lyrics' | 'eq' | 'output')`
- **`events`:** `on(event, fn)`, `off(event, fn)` (`'trackChange'`, `'playState'`, `'progress'`, `'queue'`, etc.)
- **`ui`:** (every `register*` returns an unsubscribe function)
  - `registerSidebarItem({ id, label, route, icon? }, pluginId)`
  - `registerPlayerBarControl({ id, label, icon?, onClick }, pluginId)`
  - `registerTrackMenuItem({ id, label, onClick(track) }, pluginId)`
  - `registerCustomApp({ id, route, title, mount(container) }, pluginId)`
  - `registerNowPlayingView({ id, mount(container) }, pluginId)`
  - `registerPlayerBar({ id, mount(container) }, pluginId)`
  - `registerTitleBar({ id, mount(container) }, pluginId)`
  - `registerSideRail({ id, mount(container) }, pluginId)`
  - `registerIconPack(iconsMap, pluginId)` — overrides app icons with custom inline `<svg>` strings
  - `showToast(title, subtitle?, severity?)`
- **`storage(pluginId)`:** `get(key, fallback?)`, `set(key, value)`, `remove(key)`

### Icon Pack Keys (`registerIconPack`)

Pass a `Record<WaveIconName, string>` mapping icon names to inline `<svg viewBox="0 0 24 24" ...>` strings (using `currentColor` for tinting):

`activity`, `alert`, `arrowLeft`, `arrowRight`, `sort`, `stats`, `bookmark`, `check`, `chevronDown`, `chevronLeft`, `chevronRight`, `chevronUp`, `clock`, `compass`, `copy`, `album`, `download`, `external`, `folder`, `folderOpen`, `globe`, `drive`, `headphones`, `heart`, `home`, `info`, `layers`, `library`, `queue`, `addToQueue`, `maximize`, `lyrics`, `minimize`, `moon`, `more`, `music`, `palette`, `pause`, `pin`, `play`, `plus`, `podcast`, `plugin`, `radio`, `refresh`, `repeat`, `repeatOne`, `search`, `settings`, `share`, `store`, `shuffle`, `prev`, `next`, `eq`, `sparkles`, `speaker`, `sun`, `terminal`, `trash`, `upload`, `artist`, `jam`, `volumeLow`, `volumeHigh`, `volumeMute`, `wand`, `close`.

---

## 5. Sandboxed Widget API (`widget.js`)

`widget.js` executes inside `<iframe sandbox="allow-scripts">` (without `allow-same-origin`). The parent DOM and Tauri IPC APIs are unreachable. Read-only playback state is pushed over `postMessage` and exposed via `window.LastWave`:

- `window.LastWave.currentTrack`: `{ id, title, artist, album, artworkUrl, accentColor, codec, bitDepth, sampleRateHz, durationSec } | null`
- `window.LastWave.isPlaying`: `boolean`
- `window.LastWave.positionMs`: `number`
- `window.LastWave.durationMs`: `number`
- `window.LastWave.on(event, fn)`: subscribes to `'trackChange'` or `'progress'` and returns an unsubscribe function.
- `window.LastWave.off(event, fn)`: unsubscribes a listener.

Mount your UI inside `#lw-widget-root`.

---

## 6. Conflicts & Appearance Guard

LastWave automatically detects overlapping CSS tokens (`--lw-*`) and `data-lw` selectors across active `palette`, `theme`, and `snippet` plugins and surfaces a one-click conflict resolver in **Settings → Plugins**. When a `palette` or `theme` plugin is active, conflicting built-in **Appearance** controls (Theme Mode / Accent Source) are automatically guarded.

---

## 7. Previews & Submitting Community Plugins (`source: "external"`)

Community authors keep full ownership of their repository while linking a pinned commit into `registry.json`:

1. Create a public GitHub repo containing `manifest.json`, your entry file (`colors.json`, `theme.css`, `snippet.css`, or `widget.js`), optional `theme.js`, an optional `README.md`, and `1` to `10` screenshots in `previews/` (`16:10` aspect ratio recommended, e.g. `1280x800` or `800x500`).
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
  "updatedAt": "2026-11-28",
  "repo": "your-github-handle/lastwave-your-mod",
  "commit": "0123456789abcdef0123456789abcdef01234567",
  "subpath": ""
}
```

4. Open a Pull Request. The `.github/workflows/validate-pr.yml` workflow verifies the schema, commit SHA, remote `manifest.json`, `apiVersion === 1`, and preview count automatically.
