// Retro Winamp 98 v3.0 — Espresso Bronze Edition (apiVersion: 1)
// Runs as `new Function('LastWave', 'pluginId', code)`; the returned function is the cleanup.
//
// Scope (everything here is wired to a real LastWave API call):
//  - Custom player bar: LCD clock/status/spectrum, transport, seek, volume, panel toggles.
//  - "Retro Deck" page (/app/retro-deck): big analyzer, full playlist, transport.
//  - The native Now Playing view is NOT overridden, so synced lyrics keep working;
//    theme.css restyles it instead.
//  - 16px pixel icon pack.

const DECK_ROUTE = '/app/retro-deck';
const LYRICS_ROUTE = '/now-playing';
const store = LastWave.storage(pluginId);

// ---------- helpers ----------

const fmt = (sec) => {
  const neg = sec < 0;
  const s = Math.max(0, Math.floor(Math.abs(sec || 0)));
  const m = Math.floor(s / 60);
  return `${neg ? '-' : ''}${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

// Only touch the DOM when a value really changed (keeps WebView2 idle between ticks).
const setText = (node, value) => {
  if (node.textContent !== value) node.textContent = value;
};

const safe = (fn) => (...args) => {
  try {
    return fn(...args);
  } catch (err) {
    console.error('[Retro Winamp 98]', err);
  }
};

// Pixel icon (from ICONS below) + optional caption. No text glyphs: Windows renders ♥/▶ as colour emoji.
const setIcon = (b, icon, label = '') => {
  const key = `${icon}|${label}`;
  if (b.dataset.icon === key) return;
  b.dataset.icon = key;
  b.innerHTML = ICONS[icon] ? `<span class="rw-px" aria-hidden="true">${ICONS[icon]}</span>` : '';
  if (label) b.append(el('span', 'rw-cap', label));
};

const btn = (label, title, onClick, cls = '', icon = '') => {
  const b = el('button', `rw-btn ${cls}`.trim(), icon ? null : label);
  if (icon) setIcon(b, icon, label);
  b.type = 'button';
  b.title = title;
  b.setAttribute('aria-label', title);
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    safe(onClick)(e);
  });
  b.setOn = (on) => {
    const v = on ? 'true' : 'false';
    if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v);
  };
  return b;
};

const trackSpec = (t) => {
  if (!t) return '';
  const parts = [];
  if (t.codec) parts.push(String(t.codec).toUpperCase());
  if (t.bitDepth > 0) parts.push(`${t.bitDepth}-BIT`);
  if (t.sampleRateHz > 0) parts.push(`${+(t.sampleRateHz / 1000).toFixed(1)}KHZ`);
  else if (t.bitrateKbps > 0) parts.push(`${t.bitrateKbps}KBPS`);
  return parts.join(' · ');
};

const panelIs = (name) => (LastWave.window.getRightPanel?.() || 'none') === name;
const inRoute = (route) => LastWave.nav.getPath() === route;
const toggleRoute = (route) => {
  if (inRoute(route)) LastWave.nav.back();
  else LastWave.nav.navigate(route);
};

// Real "stop": pause and rewind to the start.
const stop = () => {
  LastWave.player.pause();
  LastWave.player.seek(0);
};

// Keyboard + pointer slider with a 22px hit area (role=slider for screen readers).
const slider = ({ label, cls = '', onScrub, onCommit, step = 0.02 }) => {
  const hit = el('div', `rw-slider ${cls}`.trim());
  hit.tabIndex = 0;
  hit.setAttribute('role', 'slider');
  hit.setAttribute('aria-label', label);
  hit.setAttribute('aria-valuemin', '0');
  hit.setAttribute('aria-valuemax', '100');
  const track = el('div', 'rw-slider-track rw-sunken');
  const fill = el('div', 'rw-slider-fill');
  const thumb = el('div', 'rw-slider-thumb rw-raised');
  track.append(fill, thumb);
  hit.append(track);

  let dragging = false;
  let ratio = 0;

  const paint = (r) => {
    ratio = Math.min(1, Math.max(0, r));
    const pct = `${(ratio * 100).toFixed(2)}%`;
    fill.style.width = pct;
    thumb.style.left = pct;
    hit.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
  };
  const fromEvent = (e) => {
    const r = track.getBoundingClientRect();
    return r.width ? (e.clientX - r.left) / r.width : 0;
  };
  const end = (commit) => {
    if (!dragging) return;
    dragging = false;
    hit.removeAttribute('data-dragging');
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    safe(() => onScrub?.(ratio, false))();
    if (commit) safe(() => onCommit?.(ratio))();
  };
  const move = (e) => {
    if (!dragging) return;
    paint(fromEvent(e));
    safe(() => onScrub?.(ratio, true))();
  };
  const up = (e) => {
    if (dragging) paint(fromEvent(e));
    end(true);
  };
  const cancel = () => end(false);

  hit.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    hit.focus({ preventScroll: true });
    dragging = true;
    hit.setAttribute('data-dragging', '');
    paint(fromEvent(e));
    safe(() => onScrub?.(ratio, true))();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  });
  hit.addEventListener('keydown', (e) => {
    const map = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step, PageDown: -0.1, PageUp: 0.1 };
    let next = null;
    if (e.key in map) next = ratio + map[e.key];
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 1;
    if (next === null) return;
    e.preventDefault();
    paint(next);
    safe(() => onCommit?.(ratio))();
  });

  return {
    el: hit,
    set: (r) => {
      if (!dragging) paint(r);
    },
    dragging: () => dragging,
    destroy: () => end(false),
  };
};

// ---------- visualizer ----------

// Canvas sized to its CSS box × devicePixelRatio so bars stay crisp on scaled displays.
const visualizer = (canvas, { bars = 20, mode = () => 0 } = {}) => {
  const ctx = canvas.getContext('2d');
  let bins = [];
  let lastFrameAt = 0;
  const peaks = new Array(64).fill(0);
  let w = 0;
  let h = 0;
  let raf = 0;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    const nw = Math.max(1, Math.round(r.width * dpr));
    const nh = Math.max(1, Math.round(r.height * dpr));
    if (nw !== canvas.width || nh !== canvas.height) {
      canvas.width = nw;
      canvas.height = nh;
    }
    w = nw;
    h = nh;
  };
  const ro = new ResizeObserver(() => {
    resize();
    draw();
  });
  ro.observe(canvas);

  const cell = () => Math.max(2, Math.round((window.devicePixelRatio || 1) * 2));

  const drawGrid = () => {
    ctx.fillStyle = '#0c0805';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,191,87,0.06)';
    const c = cell();
    for (let y = c * 2; y < h; y += c * 3) ctx.fillRect(0, y, w, 1);
  };

  const sample = (i, count) => {
    if (!bins.length) return 0;
    // Map bars onto the bin array, favouring low/mid bins (where music energy is).
    const pos = Math.pow(i / count, 1.35) * bins.length;
    const a = Math.floor(pos);
    const b = Math.min(bins.length - 1, Math.max(a + 1, Math.floor(Math.pow((i + 1) / count, 1.35) * bins.length)));
    let m = 0;
    for (let k = a; k <= b && k < bins.length; k++) m = Math.max(m, bins[k] || 0);
    return Math.min(1, Math.max(0, m));
  };

  const drawSpectrum = (count) => {
    const c = cell();
    const gap = c;
    const barW = Math.max(c, Math.floor((w - gap * (count + 1)) / count));
    const usable = h - c * 2;
    for (let i = 0; i < count; i++) {
      const v = sample(i, count);
      peaks[i] = Math.max(v, (peaks[i] || 0) - 0.018);
      const x = gap + i * (barW + gap);
      const segs = Math.floor((v * usable) / (c * 1.5));
      for (let s = 0; s < segs; s++) {
        const y = h - c - (s + 1) * c * 1.5;
        const r = (s * c * 1.5) / usable;
        ctx.fillStyle = r > 0.78 ? '#ff4d2e' : r > 0.45 ? '#ffbf57' : '#58d86b';
        ctx.fillRect(x, y, barW, c);
      }
      if (peaks[i] > 0.01) {
        ctx.fillStyle = '#fff1d6';
        ctx.fillRect(x, Math.round(h - c - peaks[i] * usable) - c, barW, c);
      }
    }
  };

  const drawScope = () => {
    const c = cell();
    ctx.strokeStyle = 'rgba(255,191,87,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    const n = Math.max(2, bins.length || 32);
    ctx.strokeStyle = '#ffbf57';
    ctx.lineWidth = c;
    ctx.lineJoin = 'bevel';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const amp = Math.min(1, Math.max(0, bins[i] || 0)) * h * 0.42;
      const y = h / 2 + (i % 2 ? -amp : amp);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  const drawVu = () => {
    // Twin horizontal VU: L = low half of the spectrum, R = high half.
    const c = cell();
    const half = Math.max(1, Math.floor(bins.length / 2));
    const avg = (from, to) => {
      let s = 0;
      for (let k = from; k < to; k++) s += bins[k] || 0;
      return to > from ? Math.min(1, (s / (to - from)) * 1.8) : 0;
    };
    const levels = [avg(0, half), avg(half, bins.length)];
    const rowH = Math.floor((h - c * 6) / 2);
    const segW = c * 3;
    const total = Math.floor((w - c * 8) / segW);
    levels.forEach((lv, row) => {
      peaks[row] = Math.max(lv, (peaks[row] || 0) - 0.012);
      const y = c * 2 + row * (rowH + c * 2);
      ctx.fillStyle = '#9f7644';
      ctx.font = `${Math.max(9, rowH * 0.5)}px Consolas, monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillText(row ? 'R' : 'L', c, y + rowH / 2);
      const lit = Math.round(lv * total);
      const peakSeg = Math.round(peaks[row] * total);
      for (let s = 0; s < total; s++) {
        const r = s / total;
        const on = s < lit || s === peakSeg;
        ctx.fillStyle = on ? (r > 0.82 ? '#ff4d2e' : r > 0.6 ? '#ffbf57' : '#58d86b') : '#1d140d';
        ctx.fillRect(c * 6 + s * segW, y, segW - c, rowH);
      }
    });
  };

  const draw = () => {
    if (!ctx || !w || !h) return;
    drawGrid();
    const m = mode();
    if (m === 1) drawScope();
    else if (m === 2) drawVu();
    else drawSpectrum(bars);
    if (performance.now() - lastFrameAt > 1500) {
      // No frames: paused, Performance Mode on, or audio engine not producing FFT data.
      ctx.fillStyle = 'rgba(255,191,87,0.55)';
      ctx.font = `${Math.max(9, Math.round(h * 0.16))}px Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(LastWave.player.isPlaying() ? 'NO SIGNAL' : 'IDLE', w / 2, h / 2);
      ctx.textAlign = 'start';
    }
  };

  const schedule = () => {
    if (!raf) {
      raf = requestAnimationFrame(() => {
        raf = 0;
        draw();
      });
    }
  };

  const unsub = LastWave.player.onSpectrum((frame) => {
    bins = Array.isArray(frame?.bins) ? frame.bins : [];
    lastFrameAt = performance.now();
    schedule();
  });

  // Let peaks fall and show IDLE/NO SIGNAL when frames stop arriving.
  const idle = setInterval(() => {
    if (document.hidden) return;
    if (performance.now() - lastFrameAt > 120) {
      bins = bins.map((v) => v * 0.7);
      schedule();
    }
  }, 120);

  resize();
  draw();
  return {
    redraw: schedule,
    destroy: () => {
      ro.disconnect();
      clearInterval(idle);
      if (raf) cancelAnimationFrame(raf);
      unsub();
    },
  };
};

// Shared poll for position/volume (the player only emits events for discrete changes).
const ticker = (fn, ms = 250) => {
  const id = setInterval(() => {
    if (!document.hidden) fn();
  }, ms);
  return () => clearInterval(id);
};

const onPlayerEvents = (fn) => {
  const offs = ['trackChange', 'playState', 'progress', 'queueUpdate'].map((ev) => LastWave.events.on(ev, fn));
  return () => offs.forEach((off) => off());
};

const VIS_MODES = ['SPECTRUM', 'SCOPE', 'VU'];
let visMode = Number(store.get('visMode', 0)) || 0;
const cycleVis = () => {
  visMode = (visMode + 1) % VIS_MODES.length;
  store.set('visMode', visMode);
  return visMode;
};

// ---------- 1. Player bar ----------

const mountBar = (container) => {
  const root = el('div', 'rw-bar rw-raised');
  let showRemaining = Boolean(store.get('showRemaining', false));
  let scrubPos = null;

  // LCD
  const lcd = el('div', 'rw-lcd rw-sunken rw-bar-lcd');
  const clock = el('button', 'rw-clock');
  clock.type = 'button';
  clock.title = 'Toggle elapsed / remaining time';
  const status = el('span', 'rw-status', 'STOP');
  const time = el('span', 'rw-time', '00:00');
  clock.append(status, time);
  clock.addEventListener('click', () => {
    showRemaining = !showRemaining;
    store.set('showRemaining', showRemaining);
    refresh();
  });

  const canvas = el('canvas', 'rw-vis rw-bar-vis');
  canvas.title = 'Click to change visualizer';
  const vis = visualizer(canvas, { bars: 18, mode: () => visMode });
  canvas.addEventListener('click', () => {
    cycleVis();
    vis.redraw();
  });

  const meta = el('div', 'rw-meta');
  const title = el('div', 'rw-title');
  const sub = el('div', 'rw-sub');
  const spec = el('span', 'rw-badge');
  const artist = el('span', 'rw-artist');
  sub.append(spec, artist);
  meta.append(title, sub);
  lcd.append(clock, canvas, meta);

  // Transport + seek
  const center = el('div', 'rw-center');
  const row = el('div', 'rw-row');
  const bPrev = btn('', 'Previous', () => LastWave.player.previous(), 'rw-ico', 'prev');
  const bPlay = btn('', 'Play / Pause', () => LastWave.player.togglePlay(), 'rw-ico rw-play', 'play');
  const bStop = btn('', 'Stop', stop, 'rw-ico', 'stop');
  const bNext = btn('', 'Next', () => LastWave.player.next(), 'rw-ico', 'next');
  const bShf = btn('SHF', 'Shuffle', () => LastWave.player.toggleShuffle(), 'rw-opt');
  const bRep = btn('REP', 'Repeat (off / all / one)', () => LastWave.player.cycleRepeat(), 'rw-opt');
  const bLike = btn('', 'Like', () => LastWave.library.toggleLike(), 'rw-ico rw-like rw-opt', 'heart');
  const bLyr = btn('LYR', 'Lyrics / Now Playing', () => toggleRoute(LYRICS_ROUTE), 'rw-opt');
  const bDeck = btn('DECK', 'Retro Deck', () => toggleRoute(DECK_ROUTE), 'rw-opt rw-wide');
  const bEq = btn('EQ', 'Equalizer', () => LastWave.window.toggleRightPanel('eq'), 'rw-opt rw-wide');
  const bPl = btn('PL', 'Queue', () => LastWave.window.toggleRightPanel('queue'), 'rw-opt rw-wide');
  const bOut = btn('OUT', 'Audio output', () => LastWave.window.toggleRightPanel('output'), 'rw-opt rw-xwide');
  const bMini = btn('MINI', 'Mini player', () => LastWave.window.toggleMiniPlayer(), 'rw-opt rw-xwide');
  row.append(bPrev, bPlay, bStop, bNext, bShf, bRep, bLike, bLyr, bDeck, bEq, bPl, bOut, bMini);

  const seek = slider({
    label: 'Seek',
    cls: 'rw-seek',
    step: 0.01,
    onScrub: (r, active) => {
      const dur = LastWave.player.getDuration();
      scrubPos = active && dur > 0 ? r * dur : null;
      refresh();
    },
    onCommit: (r) => {
      const dur = LastWave.player.getDuration();
      if (dur > 0) LastWave.player.seek(r * dur);
    },
  });
  center.append(row, seek.el);

  // Volume
  const right = el('div', 'rw-vol');
  const bMute = btn('VOL', 'Mute', () => LastWave.player.toggleMute(), 'rw-mute');
  const vol = slider({
    label: 'Volume',
    cls: 'rw-volume',
    onScrub: (r, active) => {
      if (active) LastWave.player.setVolume(r);
      refresh();
    },
    onCommit: (r) => LastWave.player.setVolume(r),
  });
  const volPct = el('span', 'rw-volpct', '0%');
  right.append(bMute, vol.el, volPct);
  right.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const v = Math.min(1, Math.max(0, LastWave.player.getVolume() + (e.deltaY < 0 ? 0.05 : -0.05)));
      LastWave.player.setVolume(v);
      refresh();
    },
    { passive: false }
  );

  root.append(lcd, center, right);
  container.append(root);

  const refresh = safe(() => {
    const p = LastWave.player;
    const t = p.getCurrentTrack();
    const dur = p.getDuration();
    const pos = scrubPos ?? p.getPosition();
    const playing = p.isPlaying();
    const buffering = p.isBuffering();

    root.dataset.state = buffering ? 'load' : playing ? 'play' : t ? 'pause' : 'stop';
    setText(status, buffering ? 'LOAD' : playing ? 'PLAY' : t ? 'PAUSE' : 'STOP');
    setText(time, showRemaining && dur > 0 ? fmt(-(dur - pos)) : fmt(pos));
    setText(title, t ? t.title : 'LASTWAVE 98 · NO TRACK');
    setText(artist, t ? [t.artist, t.album].filter(Boolean).join(' — ') : 'Pick something to play');
    const s = trackSpec(t);
    setText(spec, s);
    spec.hidden = !s;
    seek.set(dur > 0 ? pos / dur : 0);
    seek.el.setAttribute('aria-valuetext', `${fmt(pos)} of ${fmt(dur)}`);

    setIcon(bPlay, playing ? 'pause' : 'play');
    bPlay.title = playing ? 'Pause' : 'Play';
    bPlay.setOn(playing);
    bShf.setOn(p.getShuffle());
    const rep = p.getRepeat();
    setText(bRep, rep === 'one' ? 'REP1' : 'REP');
    bRep.setOn(rep !== 'off');
    bLike.setOn(Boolean(t && LastWave.library.isLiked(t.id)));
    bLike.disabled = !t;
    bLyr.setOn(inRoute(LYRICS_ROUTE));
    bDeck.setOn(inRoute(DECK_ROUTE));
    bEq.setOn(panelIs('eq'));
    bPl.setOn(panelIs('queue'));
    bOut.setOn(panelIs('output'));

    const muted = p.isMuted();
    const v = muted ? 0 : p.getVolume();
    if (!vol.dragging()) vol.set(v);
    setText(volPct, muted ? 'MUTE' : `${Math.round(v * 100)}%`);
    setText(bMute, muted ? 'MUTED' : 'VOL');
    bMute.setOn(muted);
  });

  const offEvents = onPlayerEvents(refresh);
  const offTick = ticker(refresh);
  refresh();
  return () => {
    offTick();
    offEvents();
    seek.destroy();
    vol.destroy();
    vis.destroy();
    container.innerHTML = '';
  };
};

// ---------- 2. Retro Deck page ----------

const mountDeck = (container) => {
  const desk = el('div', 'rw-desk');
  const win = el('section', 'rw-window rw-raised');
  win.setAttribute('aria-label', 'Retro Deck');

  const titleBar = el('header', 'rw-titlebar');
  const titleText = el('span', 'rw-titlebar-text', 'LASTWAVE 98 — STUDIO DECK');
  const actions = el('div', 'rw-titlebar-actions');
  const tLyr = btn('LYRICS', 'Lyrics / Now Playing', () => LastWave.nav.navigate(LYRICS_ROUTE), 'rw-small');
  const tEq = btn('EQ', 'Equalizer', () => LastWave.window.toggleRightPanel('eq'), 'rw-small');
  const tPl = btn('PL', 'Queue', () => LastWave.window.toggleRightPanel('queue'), 'rw-small');
  const tOut = btn('OUT', 'Audio output', () => LastWave.window.toggleRightPanel('output'), 'rw-small');
  const tClose = btn('', 'Close deck', () => LastWave.nav.back(), 'rw-small rw-close', 'close');
  actions.append(tLyr, tEq, tPl, tOut, tClose);
  titleBar.append(titleText, actions);

  const body = el('div', 'rw-deck-body');

  // Left column: artwork + playlist
  const left = el('div', 'rw-deck-left');
  const art = el('div', 'rw-art rw-sunken');
  const artImg = el('img');
  artImg.alt = '';
  artImg.decoding = 'async';
  const artEmpty = el('span', 'rw-art-empty', 'NO DISC');
  artImg.addEventListener('error', () => {
    art.dataset.empty = 'true';
  });
  artImg.addEventListener('load', () => {
    art.dataset.empty = 'false';
  });
  art.append(artImg, artEmpty);

  const playlist = el('div', 'rw-playlist rw-sunken');
  const plHead = el('div', 'rw-pl-head');
  const plList = el('ol', 'rw-pl-list');
  plList.setAttribute('aria-label', 'Playlist');
  playlist.append(plHead, plList);
  left.append(art, playlist);

  // Right column: LCD, analyzer, seek, controls
  const right = el('div', 'rw-deck-right');
  const lcd = el('div', 'rw-lcd rw-sunken rw-deck-lcd');
  const dTitle = el('div', 'rw-deck-title');
  const dArtist = el('div', 'rw-deck-artist');
  const dInfo = el('div', 'rw-deck-info');
  const dClock = el('span', 'rw-deck-clock');
  const dSpec = el('span', 'rw-badge');
  dInfo.append(dClock, dSpec);
  lcd.append(dTitle, dArtist, dInfo);

  const visWrap = el('div', 'rw-deck-viswrap rw-sunken');
  const canvas = el('canvas', 'rw-vis rw-deck-vis');
  const modeBtn = btn(VIS_MODES[visMode], 'Change visualizer', () => {
    cycleVis();
    setText(modeBtn, VIS_MODES[visMode]);
    vis.redraw();
  }, 'rw-small rw-mode');
  visWrap.append(canvas, modeBtn);
  const vis = visualizer(canvas, { bars: 32, mode: () => visMode });
  canvas.addEventListener('click', () => modeBtn.click());

  let scrub = null;
  const seek = slider({
    label: 'Seek',
    cls: 'rw-seek rw-deck-seek',
    step: 0.01,
    onScrub: (r, active) => {
      const dur = LastWave.player.getDuration();
      scrub = active && dur > 0 ? r * dur : null;
      sync();
    },
    onCommit: (r) => {
      const dur = LastWave.player.getDuration();
      if (dur > 0) LastWave.player.seek(r * dur);
    },
  });

  const controls = el('div', 'rw-deck-controls');
  const cPrev = btn('PREV', 'Previous', () => LastWave.player.previous(), '', 'prev');
  const cPlay = btn('PLAY', 'Play / Pause', () => LastWave.player.togglePlay(), 'rw-play', 'play');
  const cStop = btn('STOP', 'Stop', stop, '', 'stop');
  const cNext = btn('NEXT', 'Next', () => LastWave.player.next(), '', 'next');
  const sep = el('span', 'rw-sep');
  const cShf = btn('SHUFFLE', 'Shuffle', () => LastWave.player.toggleShuffle(), '', 'shuffle');
  const cRep = btn('REPEAT', 'Repeat (off / all / one)', () => LastWave.player.cycleRepeat(), '', 'repeat');
  const cLike = btn('LIKE', 'Like', () => LastWave.library.toggleLike(), 'rw-like', 'heart');
  controls.append(cPrev, cPlay, cStop, cNext, sep, cShf, cRep, cLike);

  right.append(lcd, visWrap, seek.el, controls);
  body.append(left, right);
  win.append(titleBar, body);
  desk.append(win);
  container.append(desk);

  // Playlist is rebuilt only when the queue or current track changes.
  let plKey = '';
  const buildPlaylist = safe(() => {
    const q = LastWave.player.getQueue() || [];
    const cur = LastWave.player.getCurrentTrack();
    const key = `${q.length}|${q.map((x) => x.id).join(',')}|${cur?.id || ''}`;
    if (key === plKey) return;
    plKey = key;
    setText(plHead, `PLAYLIST · ${q.length} ${q.length === 1 ? 'TRACK' : 'TRACKS'}`);
    plList.replaceChildren();
    if (!q.length) {
      plList.append(el('li', 'rw-pl-empty', 'Queue is empty'));
      return;
    }
    let activeRow = null;
    q.forEach((item, i) => {
      const li = el('li');
      const b = el('button', 'rw-pl-row');
      b.type = 'button';
      const active = Boolean(cur && item.id === cur.id);
      if (active) {
        b.setAttribute('aria-current', 'true');
        activeRow = b;
      }
      b.append(
        el('span', 'rw-pl-num', `${String(i + 1).padStart(2, '0')}.`),
        el('span', 'rw-pl-name', `${item.title} — ${item.artist}`),
        el('span', 'rw-pl-dur', item.durationSec > 0 ? fmt(item.durationSec) : '')
      );
      b.title = `${item.title} — ${item.artist}`;
      b.addEventListener('click', () => LastWave.player.playAt(i));
      li.append(b);
      plList.append(li);
    });
    if (activeRow) {
      const r = activeRow;
      requestAnimationFrame(() => r.scrollIntoView({ block: 'nearest' }));
    }
  });

  let artKey = null;
  const sync = safe(() => {
    const p = LastWave.player;
    const t = p.getCurrentTrack();
    const dur = p.getDuration();
    const pos = scrub ?? p.getPosition();
    const playing = p.isPlaying();

    const nextArt = t?.artworkUrl || '';
    if (nextArt !== artKey) {
      artKey = nextArt;
      if (nextArt) {
        art.dataset.empty = 'loading';
        artImg.src = nextArt;
      } else {
        artImg.removeAttribute('src');
        art.dataset.empty = 'true';
      }
    }

    setText(dTitle, t ? t.title : 'Ready — no track loaded');
    setText(dArtist, t ? [t.artist, t.album].filter(Boolean).join(' · ') : 'Queue something to start the deck');
    setText(dClock, `${fmt(pos)} / ${fmt(dur)}`);
    const s = trackSpec(t);
    setText(dSpec, s);
    dSpec.hidden = !s;
    seek.set(dur > 0 ? pos / dur : 0);
    seek.el.setAttribute('aria-valuetext', `${fmt(pos)} of ${fmt(dur)}`);

    setIcon(cPlay, playing ? 'pause' : 'play', playing ? 'PAUSE' : 'PLAY');
    cPlay.setOn(playing);
    cShf.setOn(p.getShuffle());
    const rep = p.getRepeat();
    setIcon(cRep, rep === 'one' ? 'repeatOne' : 'repeat', rep === 'one' ? 'REPEAT 1' : rep === 'all' ? 'REPEAT ALL' : 'REPEAT');
    cRep.setOn(rep !== 'off');
    cLike.setOn(Boolean(t && LastWave.library.isLiked(t.id)));
    cLike.disabled = !t;
    tEq.setOn(panelIs('eq'));
    tPl.setOn(panelIs('queue'));
    tOut.setOn(panelIs('output'));
  });

  const onAny = () => {
    buildPlaylist();
    sync();
  };
  const offEvents = onPlayerEvents(onAny);
  const offTick = ticker(sync);
  // Queue edits made elsewhere may not emit; re-check the playlist cheaply once a second.
  const offPl = ticker(buildPlaylist, 1000);
  onAny();
  return () => {
    offTick();
    offPl();
    offEvents();
    seek.destroy();
    vis.destroy();
    container.innerHTML = '';
  };
};

// ---------- 3. Pixel icon pack (16x16, xmlns for mask-image rendering) ----------

const px = (d) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges">${d}</svg>`;

const ICONS = {
  home: px('<path d="M7 1h2v1h2v1h2v2h2v2h-2v8H9v-5H7v5H3V7H1V5h2V3h2V2h2V1z"/>'),
  search: px('<path d="M5 2h5v1h2v2h1v4h-1v2h-2v1H5v-1H3V9H2V5h1V3h2V2zm1 2v1H4v4h1v1h4V9h1V5H9V4H6zm5 8h2v1h1v2h-2v-1h-1v-2z"/>'),
  stats: px('<path d="M2 8h3v6H2V8zm4-6h3v12H6V2zm4 4h3v8h-3V6z"/>'),
  library: px('<path d="M2 2h3v12H2V2zm4 0h3v12H6V2zm4 1h4v11h-4V3z"/>'),
  playlists: px('<path d="M2 3h8v2H2V3zm0 4h7v2H2V7zm0 4h5v2H2v-2zm8-7h4v8h-2V6h-2V4zm-1 6h3v3H9v-3z"/>'),
  genres: px('<path d="M2 2h6l6 6-6 6-6-6V2zm3 3v2h2V5H5z"/>'),
  history: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm3 3v4h4V7H9V5H7z"/>'),
  mixes: px('<path d="M3 2h2v12H3V2zm4 3h2v9H7V5zm4-1h2v10h-2V4z"/>'),
  queue: px('<path d="M2 3h8v2H2V3zm0 4h6v2H2V7zm0 4h5v2H2v-2zm9-6h3v7h-2V7h-1V5zm-1 6h3v3h-3v-3z"/>'),
  addToQueue: px('<path d="M2 3h8v2H2V3zm0 4h7v2H2V7zm0 4h5v2H2v-2zm9-1h2V8h2v2h2v2h-2v2h-2v-2h-2v-2z"/>'),
  list: px('<path d="M2 3h2v2H2V3zm4 0h8v2H6V3zM2 7h2v2H2V7zm4 0h8v2H6V7zm-4 4h2v2H2v-2zm4 0h8v2H6v-2z"/>'),
  podcast: px('<path d="M5 2h6v1h2v2h1v5h-2V5h-1V4H5v1H4v5H2V5h1V3h2V2zm2 5h2v7H7V7z"/>'),
  jam: px('<path d="M3 3h4v4H3V3zm6 1h4v4H9V4zM2 9h6v5H2V9zm7 1h5v4H9v-4z"/>'),
  store: px('<path d="M5 2h6v2h3v10H2V4h3V2zm1 2v1h4V4H6zM4 6v6h8V6H4z"/>'),
  settings: px('<path d="M6 1h4v2h2l1-1 2 2-1 1v2h2v4h-2v2l1 1-2 2-1-1h-2v2H6v-2H4l-1 1-2-2 1-1V9H0V7h2V5L1 4l2-2 1 1h2V1zm1 5v4h2V6H7z"/>'),
  plugin: px('<path d="M6 1h4v3h4v4h-2v2h2v4H2v-4h2V8H2V4h4V1z"/>'),
  panelLeft: px('<path d="M2 3h12v10H2V3zm2 2v6h2V5H4zm4 0v6h4V5H8z"/>'),
  play: px('<path d="M4 2h2v2h2v2h2v1h2v2h-2v1H8v2H6v2H4V2z"/>'),
  pause: px('<path d="M3 2h4v12H3V2zm6 0h4v12H9V2z"/>'),
  stop: px('<path d="M3 3h10v10H3V3z"/>'),
  prev: px('<path d="M2 2h2v12H2V2zm10 0h2v12h-2v-2h-2v-2H8V9H6V7h2V6h2V4h2V2z"/>'),
  next: px('<path d="M12 2h2v12h-2V2zM2 2h2v2h2v2h2v1h2v2H8v1H6v2H4v2H2V2z"/>'),
  shuffle: px('<path d="M2 4h3v2H2V4zm9 0h3v2h-3V4zm-6 2h2v2H5V6zm4 0h2v2H9V6zm-2 2h2v2H7V8zm-2 2h2v2H5v-2zm4 0h2v2H9v-2zm-7 2h3v2H2v-2zm9 0h3v2h-3v-2z"/>'),
  repeat: px('<path d="M3 3h9v2h2v4h-2V5H3V3zm1 6h9v2h-9v2H2V9h2zm7-7h2v2h-2V2zm-8 9h2v2H3v-2z"/>'),
  repeatOne: px('<path d="M3 3h9v2h2v4h-2V5H3V3zm1 6h9v2h-9v2H2V9h2zm3-2h2v3H7V7z"/>'),
  heart: px('<path d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-2v2H9v2H7v-2H5v-2H3V8H2V4h1V3z"/>'),
  star: px('<path d="M7 1h2v4h5v2h-3v2h1v5h-2v-2H6v2H4V9h1V7H2V5h5V1z"/>'),
  radio: px('<path d="M3 2h2v3h9v9H2V5h1V2zm1 5v5h8V7H4zm2 2h2v2H6V9z"/>'),
  lyrics: px('<path d="M2 3h7v2H2V3zm0 4h6v2H2V7zm0 4h5v2H2v-2zm8-7h4v2h-2v5h-2V4zm-1 6h3v3H9v-3z"/>'),
  eq: px('<path d="M3 2h2v4h2v2H5v6H3V8H1V6h2V2zm4 0h2v8h2v2H9v2H7v-2H5v-2h2V2zm4 0h2v2h2v2h-2v8h-2V6H9V4h2V2z"/>'),
  speaker: px('<path d="M4 1h8v14H4V1zm3 2v2h2V3H7zm0 5v4h2V8H7z"/>'),
  headphones: px('<path d="M4 2h8v2h2v8h-3V7h1V4H4v3h1v5H2V4h2V2z"/>'),
  volume: px('<path d="M2 5h3l3-3h2v12H8l-3-3H2V5zm9 1h2v4h-2V6z"/>'),
  volumeHigh: px('<path d="M2 5h3l3-3h2v12H8l-3-3H2V5zm9 1h2v4h-2V6zm2-2h2v8h-2V4z"/>'),
  volumeLow: px('<path d="M2 5h3l3-3h2v12H8l-3-3H2V5zm9 1h2v4h-2V6z"/>'),
  volumeMute: px('<path d="M2 5h3l3-3h2v12H8l-3-3H2V5zm9 1h2v2h2v2h-2v2h-2v-2h-1V8h1V6z"/>'),
  activity: px('<path d="M1 8h3V5h2v6h2V3h2v10h2V6h2v2h1v2h-3v-2h-2v5H8V5H6v8H4V8H1z"/>'),
  visualizer: px('<path d="M2 9h2v5H2V9zm3-4h2v9H5V5zm3-3h2v12H8V2zm3 5h2v7h-2V7z"/>'),
  gauge: px('<path d="M4 3h8v2h2v7H2V5h2V3zm3 5h2l2-2v2H7z"/>'),
  music: px('<path d="M6 2h8v9h-2V4H8v8H4V9h2V2zm4 7h4v3h-4V9z"/>'),
  video: px('<path d="M2 4h9v8H2V4zm9 2l3-2v8l-3-2V6z"/>'),
  album: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm3 4v4h2V6H7z"/>'),
  artist: px('<path d="M6 2h4v4H6V2zM3 8h10v6H3V8z"/>'),
  contact: px('<path d="M6 2h4v4H6V2zM3 8h10v6H3V8z"/>'),
  arrowLeft: px('<path d="M7 2h2v2H7V2zM5 4h2v2H5V4zM3 6h11v4H3V6zm2 4h2v2H5v-2zm2 2h2v2H7v-2z"/>'),
  arrowRight: px('<path d="M7 2h2v2H7V2zm2 2h2v2H9V4zM2 6h11v4H2V6zm7 4h2v2H9v-2zm-2 2h2v2H7v-2z"/>'),
  chevronLeft: px('<path d="M9 2h2v2H9V2zM7 4h2v2H7V4zM5 6h2v4H5V6zm2 4h2v2H7v-2zm2 2h2v2H9v-2z"/>'),
  chevronRight: px('<path d="M5 2h2v2H5V2zm2 2h2v2H7V4zm2 2h2v4H9V6zM7 10h2v2H7v-2zm-2 2h2v2H5v-2z"/>'),
  chevronUp: px('<path d="M7 5h2v2H7V5zM5 7h6v2H5V7zM3 9h10v2H3V9z"/>'),
  chevronDown: px('<path d="M3 5h10v2H3V5zm2 2h6v2H5V7zm2 2h2v2H7V9z"/>'),
  chromeMinimize: px('<path d="M3 10h10v2H3v-2z"/>'),
  chromeMaximize: px('<path d="M3 3h10v10H3V3zm2 2v6h6V5H5z"/>'),
  chromeRestore: px('<path d="M5 2h9v9h-2V4H5V2zM2 5h9v9H2V5zm2 2v5h5V7H4z"/>'),
  expand: px('<path d="M2 2h5v2H4v3H2V2zm7 0h5v5h-2V4H9V2zM2 9h2v3h3v2H2V9zm10 0h2v5H9v-2h3V9z"/>'),
  maximize: px('<path d="M2 2h5v2H4v3H2V2zm7 0h5v5h-2V4H9V2zM2 9h2v3h3v2H2V9zm10 0h2v5H9v-2h3V9z"/>'),
  miniPlayer: px('<path d="M2 3h12v10H2V3zm2 2v6h8V5H4zm4 3h4v3H8V8z"/>'),
  miniContract: px('<path d="M2 3h12v10H2V3zm2 2v6h8V5H4zm1 1h4v3H5V6z"/>'),
  minimize: px('<path d="M2 3h12v10H2V3zm2 2v6h8V5H4zm4 3h4v3H8V8z"/>'),
  close: px('<path d="M2 2h2v2h2v2h4V4h2V2h2v2h-2v2h-2v4h2v2h2v2h-2v-2h-2v-2H6v2H4v2H2v-2h2v-2h2V6H4V4H2V2z"/>'),
  clear: px('<path d="M2 2h2v2h2v2h4V4h2V2h2v2h-2v2h-2v4h2v2h2v2h-2v-2h-2v-2H6v2H4v2H2v-2h2v-2h2V6H4V4H2V2z"/>'),
  more: px('<path d="M2 7h2v2H2V7zm5 0h2v2H7V7zm5 0h2v2h-2V7z"/>'),
  plus: px('<path d="M7 2h2v5h5v2H9v5H7V9H2V7h5V2z"/>'),
  remove: px('<path d="M2 7h12v2H2V7z"/>'),
  check: px('<path d="M12 3h2v2h-2V3zm-2 2h2v2h-2V5zM8 7h2v2H8V7zM6 9h2v2H6V9zM4 11h2v2H4v-2zM2 9h2v2H2V9z"/>'),
  sort: px('<path d="M4 2h2v10h2v2H4V2zm6 0h2v12h-2V2zm-2 2h2v2H8V4zm4 6h2v2h-2v-2z"/>'),
  refresh: px('<path d="M4 2h8v2h2v3h-2V4H4v4H2V4h2V2zm0 8h2v2h8V8h2v4h-2v2H4v-2H2v-2h2z"/>'),
  sync: px('<path d="M4 2h8v2h2v3h-2V4H4v4H2V4h2V2zm0 8h2v2h8V8h2v4h-2v2H4v-2H2v-2h2z"/>'),
  reset: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V9h2v3h8V4H4v2h2v2H2V4h2V2z"/>'),
  download: px('<path d="M7 2h2v6h3v2h-2v2H6v-2H4V8h3V2zM2 12h12v2H2v-2z"/>'),
  upload: px('<path d="M7 2h2v2h2v2h2v2H9v4H7V8H3V6h2V4h2V2zM2 12h12v2H2v-2z"/>'),
  edit: px('<path d="M10 2h4v4h-2v2h-2v2H8v2H6v2H2v-4h2V8h2V6h2V4h2V2z"/>'),
  trash: px('<path d="M5 2h6v2h3v2H2V4h3V2zm-1 4h8v8H4V6zm2 2v4h1V8H6zm3 0v4h1V8H9z"/>'),
  copy: px('<path d="M2 2h8v2H4v8H2V2zm4 4h8v8H6V6z"/>'),
  external: px('<path d="M9 2h5v5h-2V4H9V2zM2 4h5v2H4v6h6V9h2v5H2V4zm6 2h4v2H8V6z"/>'),
  folder: px('<path d="M1 3h5l2 2h7v8H1V3z"/>'),
  folderOpen: px('<path d="M1 3h5l2 2h6v2H4v6H1V3zm3 4h11l-2 6H2l2-6z"/>'),
  drive: px('<path d="M2 4h12v8H2V4zm2 4v2h8V8H4z"/>'),
  clock: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm3 3v4h4V7H9V5H7z"/>'),
  bookmark: px('<path d="M4 2h8v12l-4-3-4 3V2z"/>'),
  pin: px('<path d="M5 2h6v2h-1v4h2v2H9v4H7v-4H4V8h2V4H5V2z"/>'),
  share: px('<path d="M10 2h4v4h-4V2zM2 6h4v4H2V6zm8 4h4v4h-4v-4zM6 7h4v2H6V7z"/>'),
  info: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm3 3v2h2V5H7zm0 3v4h2V8H7z"/>'),
  alert: px('<path d="M7 2h2v2h2v2h2v4h2v4H1v-4h2V6h2V4h2V2zm0 4v4h2V6H7zm0 5v2h2v-2H7z"/>'),
  error: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm1 3v2h2v2H5v2h2v-2h2v2h2V9H9V7h2V5H9v2H7V5H5z"/>'),
  blocked: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm2 3v2h4V5H6zm-1 4h6v2H5V9z"/>'),
  bug: px('<path d="M6 2h4v2h2v2h2v2h-2v4H4V8H2V6h2V4h2V2zm0 4v4h4V6H6z"/>'),
  lock: px('<path d="M5 2h6v4h2v8H3V6h2V2zm2 2v2h2V4H7z"/>'),
  unlock: px('<path d="M5 2h6v2H7v2h6v8H3V6h2V2z"/>'),
  compass: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm5 3l-4 6 6-4-2-2z"/>'),
  globe: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm3 2v8h2V4H7zM4 7v2h8V7H4z"/>'),
  layers: px('<path d="M2 3h12v3H2V3zm0 4h12v3H2V7zm0 4h12v3H2v-3z"/>'),
  moon: px('<path d="M5 2h4v2H7v6h4v2H5v-2H3V4h2V2z"/>'),
  sun: px('<path d="M7 1h2v2H7V1zm0 12h2v2H7v-2zM1 7h2v2H1V7zm12 0h2v2h-2V7zM5 5h6v6H5V5z"/>'),
  palette: px('<path d="M4 2h8v2h2v6h-4v4H4v-2H2V4h2V2zm1 3v2h2V5H5zm4 0v2h2V5H9z"/>'),
  brush: px('<path d="M10 2h4v4h-2v2H9v2H6v2H3v-3h2V7h2V4h3V2z"/>'),
  sparkles: px('<path d="M7 1h2v4h4v2H9v4H7V7H3V5h4V1zm4 9h2v2h2v2h-2v2h-2v-2H9v-2h2v-2z"/>'),
  wand: px('<path d="M10 2h4v4h-2v2h-2v2H8v2H6v2H2v-4h2V8h2V6h2V4h2V2z"/>'),
  command: px('<path d="M2 3h12v10H2V3zm2 2v6h8V5H4zm1 1h2v2H5V6zm3 3h3v1H8V9z"/>'),
  terminal: px('<path d="M2 3h12v10H2V3zm2 2v6h8V5H4zm1 1h2v2H5V6zm3 3h3v1H8V9z"/>'),
};

// ---------- register ----------

const offs = [
  LastWave.ui.registerIconPack(ICONS, pluginId),
  LastWave.ui.registerPlayerBar({ id: 'retro-winamp-bar', mount: mountBar }, pluginId),
  LastWave.ui.registerCustomApp({ id: 'retro-deck-app', route: DECK_ROUTE, title: 'Retro Deck', mount: mountDeck }, pluginId),
  LastWave.ui.registerSidebarItem({ id: 'retro-deck-nav', label: 'Retro Deck', route: DECK_ROUTE, icon: 'radio' }, pluginId),
];

return () => {
  for (const off of offs) {
    try {
      off();
    } catch {
      // Host already removed the slot.
    }
  }
};
