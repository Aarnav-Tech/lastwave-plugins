/*
 * Apple Music Liquid Glass — LastWave theme script
 * Runs as a function body: LastWave and pluginId are already in scope.
 * Do not add import/export. Return a cleanup function.
 */

const ID = pluginId;
const root = document.documentElement;
const cleanups = [];
let disposed = false;

/* ------------------------------------------------------------------ */
/* 1. SF-style icon pack                                              */
/* ------------------------------------------------------------------ */

const S = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
const F = 'fill="currentColor"';

const ICONS = {
  /* Transport */
  play: `<svg viewBox="0 0 24 24" ${F}><path d="M8.2 5.1c0-.83.9-1.34 1.62-.9l10.2 6.4c.7.44.7 1.46 0 1.9l-10.2 6.4c-.72.45-1.62-.06-1.62-.9V5.1Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" ${F}><rect x="6.4" y="4.6" width="3.9" height="14.8" rx="1.3"/><rect x="13.7" y="4.6" width="3.9" height="14.8" rx="1.3"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" ${F}><path d="M7 4.6c.6 0 1.1.5 1.1 1.1v4.9l9.3-5.55c.73-.44 1.65.09 1.65.94v12.02c0 .85-.92 1.38-1.65.94L8.1 13.4v4.9c0 .6-.5 1.1-1.1 1.1s-1.1-.5-1.1-1.1V5.7c0-.6.5-1.1 1.1-1.1Z"/></svg>`,
  next: `<svg viewBox="0 0 24 24" ${F}><path d="M17 4.6c.6 0 1.1.5 1.1 1.1v12.6c0 .6-.5 1.1-1.1 1.1s-1.1-.5-1.1-1.1v-4.9l-9.3 5.55c-.73.44-1.65-.09-1.65-.94V6.06c0-.85.92-1.38 1.65-.94l9.3 5.55V5.7c0-.6.5-1.1 1.1-1.1Z"/></svg>`,
  shuffle: `<svg viewBox="0 0 24 24" ${S}><path d="M17 4.5h3.5V8"/><path d="M20.2 4.8 4 20"/><path d="M17 19.5h3.5V16"/><path d="M4 4.5l5.2 5.2M14.4 15l5.8 4.8"/></svg>`,
  repeat: `<svg viewBox="0 0 24 24" ${S}><path d="M6.5 7.5h10A3.5 3.5 0 0 1 20 11v2"/><path d="M9 4.5 6 7.5l3 3"/><path d="M17.5 16.5h-10A3.5 3.5 0 0 1 4 13v-2"/><path d="m15 13.5 3 3-3 3"/></svg>`,
  repeatOne: `<svg viewBox="0 0 24 24" ${S}><path d="M6.5 7.5h10A3.5 3.5 0 0 1 20 11v2"/><path d="M9 4.5 6 7.5l3 3"/><path d="M17.5 16.5h-10A3.5 3.5 0 0 1 4 13v-2"/><path d="m15 13.5 3 3-3 3"/><path d="M11.4 10.2 12.6 9.4v5.2" stroke-width="1.5"/></svg>`,

  /* Volume */
  volume: `<svg viewBox="0 0 24 24" ${S}><path d="M4 9.5h3.2L12 6v12l-4.8-3.5H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9a4 4 0 0 1 0 6"/></svg>`,
  volumeHigh: `<svg viewBox="0 0 24 24" ${S}><path d="M4 9.5h3.2L12 6v12l-4.8-3.5H4Z" fill="currentColor" stroke="none"/><path d="M15.3 8.7a4.6 4.6 0 0 1 0 6.6"/><path d="M18 6.4a8 8 0 0 1 0 11.2"/></svg>`,
  volumeLow: `<svg viewBox="0 0 24 24" ${S}><path d="M4 9.5h3.2L12 6v12l-4.8-3.5H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9.6a3.2 3.2 0 0 1 0 4.8"/></svg>`,
  volumeMute: `<svg viewBox="0 0 24 24" ${S}><path d="M4 9.5h3.2L12 6v12l-4.8-3.5H4Z" fill="currentColor" stroke="none"/><path d="m15.5 9.5 4.5 5M20 9.5l-4.5 5"/></svg>`,

  /* Navigation */
  home: `<svg viewBox="0 0 24 24" ${S}><path d="M3.8 10.7 12 4l8.2 6.7V19a1.6 1.6 0 0 1-1.6 1.6h-3.7v-6.1H9.1v6.1H5.4A1.6 1.6 0 0 1 3.8 19Z"/></svg>`,
  radio: `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="12" r="2.2"/><path d="M8.4 8.4a5.1 5.1 0 0 0 0 7.2M15.6 15.6a5.1 5.1 0 0 0 0-7.2"/><path d="M5.7 5.7a8.9 8.9 0 0 0 0 12.6M18.3 18.3a8.9 8.9 0 0 0 0-12.6"/></svg>`,
  album: `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.4"/></svg>`,
  artist: `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20.2c.6-3.6 3.5-5.7 7.2-5.7s6.6 2.1 7.2 5.7"/></svg>`,
  playlists: `<svg viewBox="0 0 24 24" ${S}><path d="M4 6.5h11M4 11h8M4 15.5h6"/><path d="M18 8.5v8.2"/><circle cx="16.4" cy="18.1" r="1.9" fill="currentColor" stroke="none"/><path d="M18 8.4l3-1v2.4l-3 1"/></svg>`,
  search: `<svg viewBox="0 0 24 24" ${S}><circle cx="10.8" cy="10.8" r="6.2"/><path d="m15.4 15.4 4.2 4.2"/></svg>`,
  library: `<svg viewBox="0 0 24 24" ${S}><path d="M5 5.5v13M8.5 5.5v13"/><rect x="11.4" y="5" width="3.6" height="14" rx="1.1"/><path d="m17.4 6.2 2.6 12.1"/></svg>`,
  store: `<svg viewBox="0 0 24 24" ${S}><path d="M5.4 8h13.2l-1 11.2H6.4Z"/><path d="M9 8V6.6a3 3 0 0 1 6 0V8"/></svg>`,
  jam: `<svg viewBox="0 0 24 24" ${S}><circle cx="9" cy="8.6" r="2.9"/><path d="M3.8 19.2c.5-2.9 2.7-4.6 5.2-4.6s4.7 1.7 5.2 4.6"/><path d="M15.6 6.4a2.6 2.6 0 0 1 0 5"/><path d="M16.6 14.9c2 .4 3.4 1.9 3.8 4.3"/></svg>`,
  stats: `<svg viewBox="0 0 24 24" ${S}><path d="M4.5 19.5h15"/><path d="M7 19.5v-5M11.5 19.5V9M16 19.5V6"/></svg>`,
  podcast: `<svg viewBox="0 0 24 24" ${S}><rect x="9.2" y="3.6" width="5.6" height="9.6" rx="2.8"/><path d="M6.4 11.2a5.6 5.6 0 0 0 11.2 0"/><path d="M12 16.8v3.6M9.4 20.4h5.2"/></svg>`,
  headphones: `<svg viewBox="0 0 24 24" ${S}><path d="M4.6 15.6v-3a7.4 7.4 0 0 1 14.8 0v3"/><rect x="3.3" y="14.2" width="3.4" height="5.6" rx="1.6"/><rect x="17.3" y="14.2" width="3.4" height="5.6" rx="1.6"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" ${S}><path d="M12 5v14M5 12h14"/></svg>`,
  more: `<svg viewBox="0 0 24 24" ${F}><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" ${S}><path d="M12 20s-7.4-4.35-7.4-9.4A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.4 3c0 5.05-7.4 9.4-7.4 9.4Z"/></svg>`,

  /* Player extras */
  lyrics: `<svg viewBox="0 0 24 24" ${S}><path d="M4.5 5.5h15v13h-15z" opacity=".35"/><path d="M8 9.5h8M8 13h5.5"/><circle cx="16.2" cy="15.1" r="1.6" fill="currentColor" stroke="none"/><path d="M17.8 15V9.2l-2.4.8"/></svg>`,
  queue: `<svg viewBox="0 0 24 24" ${S}><path d="M4 6.5h12M4 11h12M4 15.5h8"/><path d="M18.5 12.5v6"/><path d="m16.2 16.6 2.3 2.3 2.3-2.3"/></svg>`,
  eq: `<svg viewBox="0 0 24 24" ${S}><path d="M6 5v14M12 5v14M18 5v14"/><circle cx="6" cy="9.5" r="1.8" fill="currentColor"/><circle cx="12" cy="15" r="1.8" fill="currentColor"/><circle cx="18" cy="8" r="1.8" fill="currentColor"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="12" r="3"/><path d="M12 3.6v2.2M12 18.2v2.2M20.4 12h-2.2M5.8 12H3.6M17.9 6.1l-1.6 1.6M7.7 16.3l-1.6 1.6M17.9 17.9l-1.6-1.6M7.7 7.7 6.1 6.1"/></svg>`,
  expand: `<svg viewBox="0 0 24 24" ${S}><path d="M9 4.5H4.5V9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15"/></svg>`,
  miniPlayer: `<svg viewBox="0 0 24 24" ${S}><rect x="3.5" y="5" width="17" height="14" rx="2.4"/><rect x="12" y="12" width="6.6" height="5" rx="1.3" fill="currentColor" stroke="none"/></svg>`,
  panelLeft: `<svg viewBox="0 0 24 24" ${S}><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/></svg>`,
  chevronLeft: `<svg viewBox="0 0 24 24" ${S}><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" ${S}><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>`,
  chevronDown: `<svg viewBox="0 0 24 24" ${S}><path d="M5.5 9.5 12 16l6.5-6.5"/></svg>`,
  close: `<svg viewBox="0 0 24 24" ${S}><path d="m6 6 12 12M18 6 6 18"/></svg>`,
  check: `<svg viewBox="0 0 24 24" ${S}><path d="m5 12.5 4.6 4.5L19 6.5"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="12" r="8.3"/><path d="M12 7.4V12l3.2 2"/></svg>`,
  download: `<svg viewBox="0 0 24 24" ${S}><path d="M12 4v10.5m0 0 4-4m-4 4-4-4"/><path d="M5 18.5h14"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" ${S}><path d="M3.8 7.4A1.6 1.6 0 0 1 5.4 5.8h4l2 2.2h7.2a1.6 1.6 0 0 1 1.6 1.6v8.6a1.6 1.6 0 0 1-1.6 1.6H5.4a1.6 1.6 0 0 1-1.6-1.6Z"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" ${S}><circle cx="12" cy="12" r="8.3"/><path d="M3.8 12h16.4M12 3.7c2.3 2.2 3.5 5.1 3.5 8.3S14.3 18.1 12 20.3C9.7 18.1 8.5 15.2 8.5 12S9.7 5.9 12 3.7Z"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" ${F}><path d="m12 3 1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7Z"/><path d="m18.5 14 .9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9Z" opacity=".75"/></svg>`,
  music: `<svg viewBox="0 0 24 24" ${S}><path d="M9.5 17.2V6.1l9-1.8v10.6"/><circle cx="6.8" cy="17.6" r="2.7" fill="currentColor" stroke="none"/><circle cx="15.8" cy="15.5" r="2.7" fill="currentColor" stroke="none"/></svg>`,
  addToQueue: `<svg viewBox="0 0 24 24" ${S}><path d="M4 6.5h10M4 11h10M4 15.5h6"/><path d="M17.5 12v6M14.5 15h6"/></svg>`,
  list: `<svg viewBox="0 0 24 24" ${S}><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="5" cy="6.5" r="1.1" fill="currentColor"/><circle cx="5" cy="12" r="1.1" fill="currentColor"/><circle cx="5" cy="17.5" r="1.1" fill="currentColor"/></svg>`,
  star: `<svg viewBox="0 0 24 24" ${S}><path d="m12 4.3 2.3 4.9 5.2.7-3.8 3.7.95 5.3L12 16.4l-4.65 2.5.95-5.3-3.8-3.7 5.2-.7Z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" ${S}><path d="M5 7h14M9.5 7V4.8h5V7M7 7l.8 12.1h8.4L17 7M10.3 10.4v5.4M13.7 10.4v5.4"/></svg>`,
  streamPath: `<svg viewBox="0 0 24 24" ${S}><path d="M4 6.5h9a3 3 0 0 1 3 3v8"/><path d="m13 15 3 3 3-3"/><circle cx="4" cy="6.5" r="1.4" fill="currentColor"/></svg>`,
};

/* ------------------------------------------------------------------ */
/* 2. Artwork palette                                                 */
/* ------------------------------------------------------------------ */

let artUrl = '';
let artToken = 0;
const FALLBACK_1 = '250 36 60';
const FALLBACK_2 = '255 45 85';

const toTriplet = (hex) => {
  if (typeof hex !== 'string') return null;
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

function setArtRgb(a, b) {
  root.style.setProperty('--amw-art-rgb', a || FALLBACK_1);
  root.style.setProperty('--amw-art-rgb-2', b || FALLBACK_2);
}

function sampleArtwork(track) {
  const fallback = toTriplet(track && track.accentColor) || FALLBACK_1;
  setArtRgb(fallback, FALLBACK_2);

  const url = (track && track.artworkUrl) || '';
  if (!url) {
    /* Forget the last cover so returning to it later re-samples instead of
       sticking on this track's flat accent fallback. */
    artUrl = '';
    return;
  }
  if (url === artUrl) return;
  artUrl = url;
  const token = ++artToken;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (disposed || token !== artToken) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 20;
      canvas.height = 20;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 20, 20);
      const { data } = ctx.getImageData(0, 0, 20, 20);

      const pixels = [];

      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 160) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const lum = (max + min) / 2;
        if (lum < 26 || lum > 232) continue;
        const sat = max === 0 ? 0 : (max - min) / max;
        pixels.push([sat * 0.78 + (1 - Math.abs(lum - 132) / 132) * 0.22, r, g, b]);
      }

      if (pixels.length) {
        pixels.sort((a, b) => b[0] - a[0]);
        const [, r1, g1, b1] = pixels[0];
        let second = null;
        for (let i = 1; i < pixels.length; i++) {
          const [, r, g, b] = pixels[i];
          if (Math.abs(r - r1) + Math.abs(g - g1) + Math.abs(b - b1) > 76) {
            second = pixels[i];
            break;
          }
        }
        root.style.setProperty('--amw-art-rgb', `${r1} ${g1} ${b1}`);
        root.style.setProperty(
          '--amw-art-rgb-2',
          second ? `${second[1]} ${second[2]} ${second[3]}` : FALLBACK_2
        );
      }
    } catch (_) {
      /* Artwork hosts without CORS headers keep the accent fallback. */
    }
  };
  img.onerror = () => {
    if (!disposed && token === artToken) setArtRgb(fallback, FALLBACK_2);
  };
  img.src = url;
}

/* ------------------------------------------------------------------ */
/* 3. Registrations                                                   */
/* ------------------------------------------------------------------ */

if (LastWave && LastWave.ui && LastWave.ui.registerIconPack) {
  cleanups.push(LastWave.ui.registerIconPack(ICONS, ID));
}

if (LastWave && LastWave.ui && LastWave.ui.registerPlayerBarControl) {
  const addControl = (control) => {
    try {
      cleanups.push(LastWave.ui.registerPlayerBarControl(control, ID));
    } catch (_) {}
  };

  addControl({
    id: 'amw-lyrics',
    label: 'Lyrics',
    icon: 'lyrics',
    onClick: () => {
      if (LastWave.window && LastWave.window.toggleRightPanel) {
        LastWave.window.toggleRightPanel('lyrics');
      }
    },
  });

  addControl({
    id: 'amw-up-next',
    label: 'Up Next',
    icon: 'queue',
    onClick: () => {
      if (LastWave.window && LastWave.window.toggleRightPanel) {
        LastWave.window.toggleRightPanel('queue');
      }
    },
  });

  addControl({
    id: 'amw-search',
    label: 'Search',
    icon: 'search',
    onClick: () => {
      if (LastWave.nav && LastWave.nav.navigate) LastWave.nav.navigate('/search');
    },
  });
}

if (LastWave && LastWave.events && LastWave.events.on) {
  cleanups.push(
    LastWave.events.on('trackChange', (track) => {
      sampleArtwork(track || (LastWave.player && LastWave.player.getCurrentTrack()));
    })
  );
}

/* ------------------------------------------------------------------ */
/* 4. Boot + cleanup                                                  */
/* ------------------------------------------------------------------ */

const initialTrack = LastWave && LastWave.player ? LastWave.player.getCurrentTrack() : null;
sampleArtwork(initialTrack);

return () => {
  disposed = true;
  artToken += 1;

  for (const off of cleanups) {
    try {
      if (typeof off === 'function') off();
    } catch (_) {}
  }

  root.style.removeProperty('--amw-art-rgb');
  root.style.removeProperty('--amw-art-rgb-2');
};
