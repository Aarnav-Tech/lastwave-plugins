// Retro Winamp 98 — Interactive Shell Override (apiVersion: 1)
const fmt = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

const win98Btn = (label, title, onClick, extraStyle = '') => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = label;
  btn.title = title;
  btn.style.cssText = [
    'height:24px',
    'min-width:26px',
    'padding:0 7px',
    'background:#c0c0c0',
    'color:#111',
    'font:700 11px/1 Consolas,monospace',
    'border-top:2px solid #ffffff',
    'border-left:2px solid #ffffff',
    'border-right:2px solid #404040',
    'border-bottom:2px solid #404040',
    'cursor:pointer',
    'user-select:none',
    extraStyle,
  ].join(';');
  btn.onmousedown = () => {
    btn.style.borderTopColor = '#404040';
    btn.style.borderLeftColor = '#404040';
    btn.style.borderRightColor = '#ffffff';
    btn.style.borderBottomColor = '#ffffff';
  };
  const reset = () => {
    btn.style.borderTopColor = '#ffffff';
    btn.style.borderLeftColor = '#ffffff';
    btn.style.borderRightColor = '#404040';
    btn.style.borderBottomColor = '#404040';
  };
  btn.onmouseup = reset;
  btn.onmouseleave = reset;
  btn.onclick = onClick;
  return btn;
};

// 1. Custom Retro Winamp Player Bar
const unregBar = LastWave.ui.registerPlayerBar({
  id: 'retro-winamp-bar',
  mount(container) {
    container.style.cssText =
      'height:100%;width:100%;background:#c0c0c0;border-top:2px solid #ffffff;box-shadow:inset 0 -2px 0 #404040;display:flex;align-items:center;gap:10px;padding:6px 10px;box-sizing:border-box;font-family:Consolas,monospace;color:#111;';

    // Left: LCD Screen + Spectrum Canvas
    const lcd = document.createElement('div');
    lcd.style.cssText =
      'flex:1;min-width:220px;height:60px;background:#0a0e0c;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;padding:6px 10px;display:flex;align-items:center;gap:12px;box-sizing:border-box;overflow:hidden;';

    const timeEl = document.createElement('div');
    timeEl.style.cssText = 'color:#00ff66;font-size:20px;font-weight:700;letter-spacing:1px;min-width:64px;text-shadow:0 0 8px rgba(0,255,102,0.5);';
    timeEl.textContent = '00:00';

    const canvas = document.createElement('canvas');
    canvas.width = 140;
    canvas.height = 40;
    canvas.style.cssText = 'width:140px;height:40px;flex:none;background:#050806;border:1px solid #1c3a27;';
    const ctx = canvas.getContext('2d');

    const metaWrap = document.createElement('div');
    metaWrap.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;';
    const titleEl = document.createElement('div');
    titleEl.style.cssText = 'color:#00ff66;font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    const subEl = document.createElement('div');
    subEl.style.cssText = 'color:#73c991;font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    metaWrap.append(titleEl, subEl);

    lcd.append(timeEl, canvas, metaWrap);

    // Center: Seekbar + Winamp Transport
    const center = document.createElement('div');
    center.style.cssText = 'flex:1.2;max-width:520px;display:flex;flex-direction:column;gap:6px;';

    const seekWrap = document.createElement('div');
    seekWrap.style.cssText =
      'position:relative;height:12px;background:#1a1d24;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;cursor:pointer;';
    const seekFill = document.createElement('div');
    seekFill.style.cssText = 'height:100%;width:0%;background:linear-gradient(90deg,#00aa44,#00ff66);';
    seekWrap.appendChild(seekFill);
    seekWrap.onclick = (e) => {
      const dur = LastWave.player.getDuration();
      if (!dur) return;
      const rect = seekWrap.getBoundingClientRect();
      const r = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      LastWave.player.seek(r * dur);
    };

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:4px;';
    const btnPrev = win98Btn('|<', 'Previous', () => LastWave.player.previous());
    const btnPlay = win98Btn('>', 'Play', () => LastWave.player.play());
    const btnPause = win98Btn('||', 'Pause', () => LastWave.player.pause());
    const btnNext = win98Btn('>|', 'Next', () => LastWave.player.next());
    const btnShf = win98Btn('SHF', 'Shuffle', () => LastWave.player.toggleShuffle());
    const btnRep = win98Btn('REP', 'Repeat', () => LastWave.player.cycleRepeat());
    const btnLike = win98Btn('♥', 'Like track', () => LastWave.library.toggleLike());
    const btnNp = win98Btn('CRT DECK', 'Open Retro Now Playing', () => LastWave.nav.navigate('/now-playing'), 'background:#000080;color:#fff;');
    btnRow.append(btnPrev, btnPlay, btnPause, btnNext, btnShf, btnRep, btnLike, btnNp);

    center.append(btnRow, seekWrap);

    // Right: Volume + Quick Panels
    const right = document.createElement('div');
    right.style.cssText = 'display:flex;align-items:center;gap:6px;flex:none;';
    const volLabel = document.createElement('span');
    volLabel.style.cssText = 'font-size:11px;font-weight:700;min-width:34px;text-align:right;';
    const volBar = document.createElement('div');
    volBar.style.cssText =
      'width:76px;height:12px;background:#1a1d24;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;cursor:pointer;';
    const volFill = document.createElement('div');
    volFill.style.cssText = 'height:100%;background:#00ff66;';
    volBar.appendChild(volFill);
    volBar.onclick = (e) => {
      const rect = volBar.getBoundingClientRect();
      const r = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      LastWave.player.setVolume(r);
    };
    const btnMute = win98Btn('MUTE', 'Toggle Mute', () => LastWave.player.toggleMute());
    right.append(btnMute, volBar, volLabel);

    container.append(lcd, center, right);

    const refresh = () => {
      const t = LastWave.player.getCurrentTrack();
      const pos = LastWave.player.getPosition();
      const dur = LastWave.player.getDuration();
      timeEl.textContent = fmt(pos);
      titleEl.textContent = t ? `${t.title} — ${t.artist}` : '*** WINAMP 2.98 · IDLE ***';
      subEl.textContent = t
        ? `${t.codec || 'AUDIO'} · ${Math.round((t.sampleRateHz || 44100) / 1000)}kHz · ${fmt(pos)} / ${fmt(dur)}`
        : 'Select a track from LastWave to begin playback';
      seekFill.style.width = dur > 0 ? `${Math.min(100, (pos / dur) * 100)}%` : '0%';
      const v = LastWave.player.isMuted() ? 0 : Math.round(LastWave.player.getVolume() * 100);
      volFill.style.width = `${v}%`;
      volLabel.textContent = `${v}%`;
      btnShf.style.color = LastWave.player.getShuffle() ? '#000080' : '#111';
      btnRep.textContent = LastWave.player.getRepeat() === 'one' ? 'REP1' : 'REP';
      btnRep.style.color = LastWave.player.getRepeat() !== 'off' ? '#000080' : '#111';
      btnLike.style.color = t && LastWave.library.isLiked(t.id) ? '#c4003a' : '#111';
    };

    const unsubSpec = LastWave.player.onSpectrum((frame) => {
      if (!ctx) return;
      ctx.fillStyle = '#050806';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const bins = frame.bins || [];
      const count = Math.min(24, bins.length || 24);
      const barW = Math.floor(canvas.width / count) - 1;
      for (let i = 0; i < count; i++) {
        const val = Math.min(1, Math.max(0, bins[i] || 0));
        const h = Math.max(2, Math.round(val * (canvas.height - 4)));
        ctx.fillStyle = val > 0.78 ? '#ff4444' : val > 0.48 ? '#ffd000' : '#00ff66';
        ctx.fillRect(i * (barW + 1), canvas.height - h - 1, barW, h);
      }
    });

    refresh();
    const timer = setInterval(refresh, 250);
    return () => {
      clearInterval(timer);
      unsubSpec();
    };
  },
}, pluginId);

// 2. Full-Screen Retro CRT Now Playing Override
const mountDeck = (container) => {
  container.style.cssText =
    'height:100%;width:100%;background:#008080;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;font-family:Consolas,monospace;';

  const win = document.createElement('div');
  win.style.cssText =
    'width:min(820px,100%);background:#c0c0c0;border-top:2px solid #ffffff;border-left:2px solid #ffffff;border-right:2px solid #404040;border-bottom:2px solid #404040;padding:4px;box-shadow:6px 6px 0 rgba(0,0,0,0.45);';

  const titleBar = document.createElement('div');
  titleBar.style.cssText =
    'background:linear-gradient(90deg,#000080,#1084d0);color:#fff;padding:4px 8px;display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:700;';
  const titleTxt = document.createElement('span');
  titleTxt.textContent = 'LASTWAVE RETRO CRT DECK — WINAMP EDITION';
  const closeBtn = win98Btn('X', 'Return Home', () => LastWave.nav.navigate('/home'), 'height:20px;min-width:22px;padding:0;');
  titleBar.append(titleTxt, closeBtn);

  const body = document.createElement('div');
  body.style.cssText = 'padding:16px;display:grid;grid-template-columns:220px 1fr;gap:18px;align-items:center;';

  const artBox = document.createElement('div');
  artBox.style.cssText =
    'width:220px;height:220px;background:#0a0e0c;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;display:flex;align-items:center;justify-content:center;overflow:hidden;';
  const artImg = document.createElement('img');
  artImg.style.cssText = 'width:100%;height:100%;object-fit:cover;display:none;';
  const artEmpty = document.createElement('span');
  artEmpty.style.cssText = 'color:#00ff66;font-size:12px;';
  artEmpty.textContent = 'NO DISC';
  artBox.append(artImg, artEmpty);

  const right = document.createElement('div');
  right.style.cssText = 'display:flex;flex-direction:column;gap:12px;min-width:0;';

  const lcd = document.createElement('div');
  lcd.style.cssText =
    'background:#070b09;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;padding:14px;color:#00ff66;';
  const trackName = document.createElement('div');
  trackName.style.cssText = 'font-size:20px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  const artistName = document.createElement('div');
  artistName.style.cssText = 'font-size:13px;color:#7de8a5;margin-top:4px;';
  const clockRow = document.createElement('div');
  clockRow.style.cssText = 'font-size:12px;color:#5cb87f;margin-top:8px;';
  lcd.append(trackName, artistName, clockRow);

  const spec = document.createElement('canvas');
  spec.width = 480;
  spec.height = 110;
  spec.style.cssText =
    'width:100%;height:110px;background:#050806;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;';
  const sctx = spec.getContext('2d');

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;align-items:center;gap:6px;';
  controls.append(
    win98Btn('|< PREV', 'Previous', () => LastWave.player.previous()),
    win98Btn('> PLAY / PAUSE', 'Play / Pause', () => LastWave.player.togglePlay()),
    win98Btn('>| NEXT', 'Next', () => LastWave.player.next()),
    win98Btn('♥ LIKE', 'Like', () => LastWave.library.toggleLike())
  );

  right.append(lcd, spec, controls);
  body.append(artBox, right);
  win.append(titleBar, body);
  container.appendChild(win);

  const sync = () => {
    const t = LastWave.player.getCurrentTrack();
    const pos = LastWave.player.getPosition();
    const dur = LastWave.player.getDuration();
    if (t && t.artworkUrl) {
      artImg.src = t.artworkUrl;
      artImg.style.display = 'block';
      artEmpty.style.display = 'none';
    } else {
      artImg.style.display = 'none';
      artEmpty.style.display = 'block';
    }
    trackName.textContent = t ? t.title : 'Ready — No Track Loaded';
    artistName.textContent = t ? `${t.artist}${t.album ? ' · ' + t.album : ''}` : 'LastWave 98';
    clockRow.textContent = t ? `${fmt(pos)} / ${fmt(dur)} · ${t.codec} ${t.bitDepth}-bit` : '00:00 / 00:00';
  };

  const unsub = LastWave.player.onSpectrum((frame) => {
    if (!sctx) return;
    sctx.fillStyle = '#050806';
    sctx.fillRect(0, 0, spec.width, spec.height);
    const bins = frame.bins || [];
    const n = Math.min(32, bins.length || 32);
    const bw = Math.floor(spec.width / n) - 2;
    for (let i = 0; i < n; i++) {
      const v = Math.min(1, Math.max(0, bins[i] || 0));
      const h = Math.max(3, Math.round(v * (spec.height - 8)));
      sctx.fillStyle = v > 0.78 ? '#ff4444' : v > 0.45 ? '#ffd000' : '#00ff66';
      sctx.fillRect(i * (bw + 2) + 2, spec.height - h - 3, bw, h);
    }
  });

  sync();
  const id = setInterval(sync, 250);
  return () => {
    clearInterval(id);
    unsub();
  };
};

const unregNp = LastWave.ui.registerNowPlayingView({ id: 'retro-winamp-np', mount: mountDeck }, pluginId);
const unregApp = LastWave.ui.registerCustomApp(
  { id: 'retro-deck-app', route: '/app/retro-deck', title: 'Retro Deck', mount: mountDeck },
  pluginId
);
const unregSide = LastWave.ui.registerSidebarItem(
  { id: 'retro-deck-nav', label: 'Retro Deck', route: '/app/retro-deck', icon: 'radio' },
  pluginId
);

return () => {
  unregBar();
  unregNp();
  unregApp();
  unregSide();
};
