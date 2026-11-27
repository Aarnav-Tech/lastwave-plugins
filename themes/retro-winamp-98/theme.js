// Retro Winamp 98 v2.0 — Ultimate Interactive Shell & 69-Icon Pixel Pack (apiVersion: 1)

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
    'color:#111111',
    'font:700 11px/1 Consolas,monospace',
    'border-top:2px solid #ffffff',
    'border-left:2px solid #ffffff',
    'border-right:2px solid #404040',
    'border-bottom:2px solid #404040',
    'cursor:pointer',
    'user-select:none',
    'display:inline-flex',
    'align-items:center',
    'justify-content:center',
    'gap:4px',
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

// Draw Winamp spectrum with falling peak-hold caps
const drawSpectrumWithPeaks = (ctx, w, h, bins, peaks, barCount) => {
  ctx.fillStyle = '#050806';
  ctx.fillRect(0, 0, w, h);

  // Subtle CRT grid lines
  ctx.fillStyle = 'rgba(0, 255, 102, 0.06)';
  for (let y = 4; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }

  const gap = 2;
  const barW = Math.max(2, Math.floor((w - gap * (barCount + 1)) / barCount));
  for (let i = 0; i < barCount; i++) {
    const val = Math.min(1, Math.max(0, bins[i] || 0));
    const barH = Math.max(2, Math.round(val * (h - 6)));
    peaks[i] = Math.max(val, (peaks[i] || 0) - 0.025);
    const peakY = Math.max(2, h - 3 - Math.round(peaks[i] * (h - 6)));
    const x = gap + i * (barW + gap);

    // Segmented Winamp bar blocks
    for (let segY = h - 3; segY >= h - 3 - barH; segY -= 3) {
      const ratio = (h - 3 - segY) / (h - 6);
      ctx.fillStyle = ratio > 0.76 ? '#ff3b3b' : ratio > 0.48 ? '#ffd000' : '#00ff66';
      ctx.fillRect(x, segY - 1, barW, 2);
    }

    // Falling white-gold peak cap
    ctx.fillStyle = '#e8fff0';
    ctx.fillRect(x, peakY, barW, 2);
  }
};

// Draw Retro Phosphor Oscilloscope
const drawOscilloscope = (ctx, w, h, bins) => {
  ctx.fillStyle = '#050806';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(0, 255, 102, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  const len = bins.length || 32;
  ctx.strokeStyle = '#00ff66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < len; i++) {
    const x = (i / Math.max(1, len - 1)) * w;
    const sign = i % 2 === 0 ? 1 : -1;
    const amp = Math.min(1, Math.max(0, bins[i] || 0)) * (h * 0.42);
    const y = h / 2 + sign * amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
};

// 1. Custom Retro Winamp 2.98 Player Bar
const unregBar = LastWave.ui.registerPlayerBar(
  {
    id: 'retro-winamp-bar',
    mount(container) {
      container.style.cssText =
        'height:100%;width:100%;background:#c0c0c0;border-top:2px solid #ffffff;box-shadow:inset 0 -2px 0 #404040;display:flex;align-items:center;gap:10px;padding:6px 10px;box-sizing:border-box;font-family:Consolas,monospace;color:#111;';

      // Left: Winamp LCD Screen + Peak-Hold Spectrum
      const lcd = document.createElement('div');
      lcd.style.cssText =
        'flex:1.15;min-width:260px;height:64px;background:#070b09;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;padding:6px 10px;display:flex;align-items:center;gap:12px;box-sizing:border-box;overflow:hidden;';

      const clockWrap = document.createElement('div');
      clockWrap.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;min-width:68px;';
      const statusLed = document.createElement('div');
      statusLed.style.cssText = 'font-size:9px;font-weight:700;letter-spacing:1px;color:#00aa44;';
      statusLed.textContent = '■ STOP';
      const timeEl = document.createElement('div');
      timeEl.style.cssText =
        'color:#00ff66;font-size:21px;font-weight:700;letter-spacing:1px;line-height:1.05;text-shadow:0 0 8px rgba(0,255,102,0.55);';
      timeEl.textContent = '00:00';
      clockWrap.append(statusLed, timeEl);

      const canvas = document.createElement('canvas');
      canvas.width = 148;
      canvas.height = 46;
      canvas.style.cssText = 'width:148px;height:46px;flex:none;background:#050806;border:1px solid #1c3a27;';
      const ctx = canvas.getContext('2d');
      const barPeaks = new Array(20).fill(0);

      const metaWrap = document.createElement('div');
      metaWrap.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;';
      const titleEl = document.createElement('div');
      titleEl.style.cssText =
        'color:#00ff66;font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      const badgeRow = document.createElement('div');
      badgeRow.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:10px;color:#73c991;';
      const specBadge = document.createElement('span');
      specBadge.style.cssText = 'padding:1px 4px;border:1px solid #1f5c35;background:#0b1f13;color:#00ff66;font-weight:700;';
      const subEl = document.createElement('span');
      subEl.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      badgeRow.append(specBadge, subEl);
      metaWrap.append(titleEl, badgeRow);

      lcd.append(clockWrap, canvas, metaWrap);

      // Center: Transport + Beveled Seekbar
      const center = document.createElement('div');
      center.style.cssText = 'flex:1.15;max-width:520px;display:flex;flex-direction:column;gap:6px;';

      const seekWrap = document.createElement('div');
      seekWrap.style.cssText =
        'position:relative;height:12px;background:#14171e;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;cursor:pointer;';
      const seekFill = document.createElement('div');
      seekFill.style.cssText = 'height:100%;width:0%;background:linear-gradient(90deg,#00993d,#00ff66);';
      seekWrap.appendChild(seekFill);
      seekWrap.onclick = (e) => {
        const dur = LastWave.player.getDuration();
        if (!dur) return;
        const rect = seekWrap.getBoundingClientRect();
        const r = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        LastWave.player.seek(r * dur);
      };

      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:3px;flex-wrap:nowrap;';
      const btnPrev = win98Btn('|<', 'Previous', () => LastWave.player.previous());
      const btnPlay = win98Btn('>', 'Play', () => LastWave.player.play());
      const btnPause = win98Btn('||', 'Pause', () => LastWave.player.pause());
      const btnNext = win98Btn('>|', 'Next', () => LastWave.player.next());
      const btnShf = win98Btn('SHF', 'Shuffle', () => LastWave.player.toggleShuffle());
      const btnRep = win98Btn('REP', 'Repeat', () => LastWave.player.cycleRepeat());
      const btnLike = win98Btn('♥', 'Like track', () => LastWave.library.toggleLike());
      const btnEq = win98Btn('EQ', 'Equalizer', () => LastWave.window.toggleRightPanel('eq'));
      const btnPl = win98Btn('PL', 'Queue / Playlist', () => LastWave.window.toggleRightPanel('queue'));
      const btnNp = win98Btn(
        'CRT DECK',
        'Open Retro Now Playing',
        () => LastWave.nav.navigate('/now-playing'),
        'background:#000080;color:#ffffff;'
      );
      btnRow.append(btnPrev, btnPlay, btnPause, btnNext, btnShf, btnRep, btnLike, btnEq, btnPl, btnNp);

      center.append(btnRow, seekWrap);

      // Right: Mute + Volume Bar + %
      const right = document.createElement('div');
      right.style.cssText = 'display:flex;align-items:center;gap:6px;flex:none;';
      const volLabel = document.createElement('span');
      volLabel.style.cssText = 'font-size:11px;font-weight:700;min-width:34px;text-align:right;';
      const volBar = document.createElement('div');
      volBar.style.cssText =
        'width:76px;height:12px;background:#14171e;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;cursor:pointer;';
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
        const playing = LastWave.player.isPlaying();
        statusLed.textContent = playing ? '▶ PLAY' : t ? '❚❚ PAUSE' : '■ STOP';
        statusLed.style.color = playing ? '#00ff66' : '#8fd6a8';
        timeEl.textContent = fmt(pos);
        titleEl.textContent = t ? `${t.title} — ${t.artist}` : '*** WINAMP 2.98 · IDLE ***';
        specBadge.textContent = t ? (t.codec || 'AUDIO').toUpperCase() : 'STEREO';
        subEl.textContent = t
          ? `${Math.round((t.sampleRateHz || 44100) / 1000)}kHz · ${fmt(pos)} / ${fmt(dur)}`
          : 'Ready for playback';
        seekFill.style.width = dur > 0 ? `${Math.min(100, (pos / dur) * 100)}%` : '0%';
        const v = LastWave.player.isMuted() ? 0 : Math.round(LastWave.player.getVolume() * 100);
        volFill.style.width = `${v}%`;
        volLabel.textContent = `${v}%`;
        btnShf.style.color = LastWave.player.getShuffle() ? '#000080' : '#111111';
        btnRep.textContent = LastWave.player.getRepeat() === 'one' ? 'REP1' : 'REP';
        btnRep.style.color = LastWave.player.getRepeat() !== 'off' ? '#000080' : '#111111';
        btnLike.style.color = t && LastWave.library.isLiked(t.id) ? '#c4003a' : '#111111';
      };

      const unsubSpec = LastWave.player.onSpectrum((frame) => {
        if (!ctx) return;
        drawSpectrumWithPeaks(ctx, canvas.width, canvas.height, frame.bins || [], barPeaks, 20);
      });

      refresh();
      const timer = setInterval(refresh, 200);
      return () => {
        clearInterval(timer);
        unsubSpec();
      };
    },
  },
  pluginId
);

// 2. Full-Screen Retro Win98 / Winamp CRT Workstation
const mountDeck = (container) => {
  container.style.cssText =
    'height:100%;width:100%;background:#008080;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;font-family:Consolas,monospace;overflow:auto;';

  const win = document.createElement('div');
  win.style.cssText =
    'width:min(880px,100%);background:#c0c0c0;border-top:2px solid #ffffff;border-left:2px solid #ffffff;border-right:2px solid #404040;border-bottom:2px solid #404040;padding:4px;box-shadow:6px 6px 0 rgba(0,0,0,0.48);';

  const titleBar = document.createElement('div');
  titleBar.style.cssText =
    'background:linear-gradient(90deg,#000080,#1084d0);color:#ffffff;padding:4px 8px;display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:700;';
  const titleTxt = document.createElement('span');
  titleTxt.textContent = '⚡ WINAMP 2.98 — LASTWAVE CRT WORKSTATION';
  const titleActions = document.createElement('div');
  titleActions.style.cssText = 'display:flex;gap:3px;';
  const eqBtn = win98Btn('EQ', 'Toggle Equalizer', () => LastWave.window.toggleRightPanel('eq'), 'height:20px;font-size:10px;');
  const qBtn = win98Btn('PL', 'Toggle Queue', () => LastWave.window.toggleRightPanel('queue'), 'height:20px;font-size:10px;');
  const closeBtn = win98Btn('X', 'Return Home', () => LastWave.nav.navigate('/home'), 'height:20px;min-width:22px;padding:0;');
  titleActions.append(eqBtn, qBtn, closeBtn);
  titleBar.append(titleTxt, titleActions);

  const body = document.createElement('div');
  body.style.cssText = 'padding:14px;display:grid;grid-template-columns:230px 1fr;gap:16px;align-items:stretch;';

  // Left: Sunken CRT Art Bay + Up Next Strip
  const leftCol = document.createElement('div');
  leftCol.style.cssText = 'display:flex;flex-direction:column;gap:10px;';

  const artBox = document.createElement('div');
  artBox.style.cssText =
    'width:230px;height:230px;background:#0a0e0c;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;';
  const artImg = document.createElement('img');
  artImg.style.cssText = 'width:100%;height:100%;object-fit:cover;display:none;';
  const artEmpty = document.createElement('span');
  artEmpty.style.cssText = 'color:#00ff66;font-size:12px;font-weight:700;';
  artEmpty.textContent = 'NO DISC LOADED';
  artBox.append(artImg, artEmpty);

  const upNextBox = document.createElement('div');
  upNextBox.style.cssText =
    'flex:1;min-height:64px;background:#070b09;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;padding:8px;color:#7de8a5;font-size:11px;display:flex;flex-direction:column;justify-content:center;gap:3px;';
  const upNextHdr = document.createElement('div');
  upNextHdr.style.cssText = 'font-size:9.5px;color:#00aa44;font-weight:700;letter-spacing:1px;';
  upNextHdr.textContent = 'PLAYLIST · UP NEXT';
  const upNextTxt = document.createElement('div');
  upNextTxt.style.cssText = 'color:#00ff66;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700;';
  upNextBox.append(upNextHdr, upNextTxt);
  leftCol.append(artBox, upNextBox);

  // Right: LCD + Interactive Spectrum/Oscilloscope + Seekbar + Controls
  const right = document.createElement('div');
  right.style.cssText = 'display:flex;flex-direction:column;gap:10px;min-width:0;';

  const lcd = document.createElement('div');
  lcd.style.cssText =
    'background:#070b09;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;padding:12px 14px;color:#00ff66;';
  const trackName = document.createElement('div');
  trackName.style.cssText = 'font-size:19px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  const artistName = document.createElement('div');
  artistName.style.cssText = 'font-size:12.5px;color:#7de8a5;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  const clockRow = document.createElement('div');
  clockRow.style.cssText = 'font-size:11.5px;color:#5cb87f;margin-top:6px;display:flex;justify-content:space-between;';
  lcd.append(trackName, artistName, clockRow);

  let oscMode = false;
  const specWrap = document.createElement('div');
  specWrap.style.cssText = 'position:relative;cursor:pointer;';
  specWrap.title = 'Click to switch Spectrum / Oscilloscope';
  const spec = document.createElement('canvas');
  spec.width = 500;
  spec.height = 128;
  spec.style.cssText =
    'width:100%;height:128px;display:block;background:#050806;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;';
  const modeTag = document.createElement('span');
  modeTag.style.cssText =
    'position:absolute;top:6px;right:8px;font-size:9.5px;font-weight:700;color:#00ff66;background:rgba(0,0,0,0.65);padding:1px 5px;border:1px solid #1c3a27;pointer-events:none;';
  modeTag.textContent = 'SPECTRUM';
  specWrap.append(spec, modeTag);
  specWrap.onclick = () => {
    oscMode = !oscMode;
    modeTag.textContent = oscMode ? 'OSCILLOSCOPE' : 'SPECTRUM';
  };
  const sctx = spec.getContext('2d');
  const deckPeaks = new Array(28).fill(0);

  const deckSeek = document.createElement('div');
  deckSeek.style.cssText =
    'height:14px;background:#14171e;border-top:2px solid #404040;border-left:2px solid #404040;border-right:2px solid #ffffff;border-bottom:2px solid #ffffff;cursor:pointer;';
  const deckSeekFill = document.createElement('div');
  deckSeekFill.style.cssText = 'height:100%;width:0%;background:linear-gradient(90deg,#00993d,#00ff66);';
  deckSeek.appendChild(deckSeekFill);
  deckSeek.onclick = (e) => {
    const dur = LastWave.player.getDuration();
    if (!dur) return;
    const rect = deckSeek.getBoundingClientRect();
    const r = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    LastWave.player.seek(r * dur);
  };

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;';
  const dLike = win98Btn('♥ LIKE', 'Like', () => LastWave.library.toggleLike());
  const dLyr = win98Btn('LYRICS', 'Toggle Lyrics Panel', () => LastWave.window.toggleRightPanel('lyrics'));
  controls.append(
    win98Btn('|< PREV', 'Previous', () => LastWave.player.previous()),
    win98Btn('> PLAY / PAUSE', 'Play / Pause', () => LastWave.player.togglePlay()),
    win98Btn('>| NEXT', 'Next', () => LastWave.player.next()),
    dLike,
    dLyr
  );

  right.append(lcd, specWrap, deckSeek, controls);
  body.append(leftCol, right);
  win.append(titleBar, body);
  container.appendChild(win);

  const sync = () => {
    const t = LastWave.player.getCurrentTrack();
    const pos = LastWave.player.getPosition();
    const dur = LastWave.player.getDuration();
    const q = LastWave.player.getQueue() || [];
    const idx = t ? q.findIndex((x) => x.id === t.id) : -1;
    const nextT = idx >= 0 && idx + 1 < q.length ? q[idx + 1] : null;

    if (t && t.artworkUrl) {
      if (artImg.src !== t.artworkUrl) artImg.src = t.artworkUrl;
      artImg.style.display = 'block';
      artEmpty.style.display = 'none';
    } else {
      artImg.style.display = 'none';
      artEmpty.style.display = 'block';
    }
    trackName.textContent = t ? t.title : 'Ready — No Track Loaded';
    artistName.textContent = t ? `${t.artist}${t.album ? ' · ' + t.album : ''}` : 'LastWave 98';
    clockRow.textContent = t
      ? `${fmt(pos)} / ${fmt(dur)}   ·   ${(t.codec || 'AUDIO').toUpperCase()} ${t.bitDepth || 16}-bit / ${Math.round((t.sampleRateHz || 44100) / 1000)}kHz`
      : '00:00 / 00:00';
    deckSeekFill.style.width = dur > 0 ? `${Math.min(100, (pos / dur) * 100)}%` : '0%';
    upNextTxt.textContent = nextT ? `${nextT.title} — ${nextT.artist}` : 'End of queue';
    dLike.style.color = t && LastWave.library.isLiked(t.id) ? '#c4003a' : '#111111';
  };

  const unsub = LastWave.player.onSpectrum((frame) => {
    if (!sctx) return;
    if (oscMode) {
      drawOscilloscope(sctx, spec.width, spec.height, frame.bins || []);
    } else {
      drawSpectrumWithPeaks(sctx, spec.width, spec.height, frame.bins || [], deckPeaks, 28);
    }
  });

  sync();
  const id = setInterval(sync, 200);
  return () => {
    clearInterval(id);
    unsub();
  };
};

// 3. Complete 69-Icon 16x16 Crisp Pixel-Art Icon Pack
const px = (d) =>
  `<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges">${d}</svg>`;

const unregIcons = LastWave.ui.registerIconPack(
  {
    home: px('<path d="M7 1h2v1h2v1h2v2h2v2h-2v8H9v-5H7v5H3V7H1V5h2V3h2V2h2V1z"/>'),
    search: px('<path d="M5 2h5v1h2v2h1v4h-1v2h-2v1H5v-1H3V9H2V5h1V3h2V2zm1 2v1H4v4h1v1h4V9h1V5H9V4H6zm5 8h2v1h1v2h-2v-1h-1v-2z"/>'),
    stats: px('<path d="M2 8h3v6H2V8zm4-6h3v12H6V2zm4 4h3v8h-3V6z"/>'),
    library: px('<path d="M2 2h3v12H2V2zm4 0h3v12H6V2zm4 1h4v11h-4V3z"/>'),
    queue: px('<path d="M2 3h8v2H2V3zm0 4h6v2H2V7zm0 4h5v2H2v-2zm9-6h3v7h-2V7h-1V5zm-1 6h3v3h-3v-3z"/>'),
    addToQueue: px('<path d="M2 3h8v2H2V3zm0 4h7v2H2V7zm0 4h5v2H2v-2zm9-1h2V8h2v2h2v2h-2v2h-2v-2h-2v-2z"/>'),
    podcast: px('<path d="M5 2h6v1h2v2h1v5h-2V5h-1V4H5v1H4v5H2V5h1V3h2V2zm2 5h2v7H7V7z"/>'),
    jam: px('<path d="M3 3h4v4H3V3zm6 1h4v4H9V4zM2 9h6v5H2V9zm7 1h5v4H9v-4z"/>'),
    store: px('<path d="M5 2h6v2h3v10H2V4h3V2zm1 2v1h4V4H6zM4 6v6h8V6H4z"/>'),
    settings: px('<path d="M6 1h4v2h2l1-1 2 2-1 1v2h2v4h-2v2l1 1-2 2-1-1h-2v2H6v-2H4l-1 1-2-2 1-1V9H0V7h2V5L1 4l2-2 1 1h2V1zm1 5v4h2V6H7z"/>'),
    plugin: px('<path d="M6 1h4v3h4v4h-2v2h2v4H2v-4h2V8H2V4h4V1z"/>'),
    play: px('<path d="M4 2h2v2h2v2h2v1h2v2h-2v1H8v2H6v2H4V2z"/>'),
    pause: px('<path d="M3 2h4v12H3V2zm6 0h4v12H9V2z"/>'),
    prev: px('<path d="M2 2h2v12H2V2zm10 0h2v12h-2v-2h-2v-2H8V9H6V7h2V6h2V4h2V2z"/>'),
    next: px('<path d="M12 2h2v12h-2V2zM2 2h2v2h2v2h2v1h2v2H8v1H6v2H4v2H2V2z"/>'),
    shuffle: px('<path d="M2 4h3v2H2V4zm9 0h3v2h-3V4zm-6 2h2v2H5V6zm4 0h2v2H9V6zm-2 2h2v2H7V8zm-2 2h2v2H5v-2zm4 0h2v2H9v-2zm-7 2h3v2H2v-2zm9 0h3v2h-3v-2z"/>'),
    repeat: px('<path d="M3 3h9v2h2v4h-2V5H3V3zm1 6h9v2h-9v2H2V9h2zm7-7h2v2h-2V2zm-8 9h2v2H3v-2z"/>'),
    repeatOne: px('<path d="M3 3h9v2h2v4h-2V5H3V3zm1 6h9v2h-9v2H2V9h2zm3-2h2v3H7V7z"/>'),
    heart: px('<path d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-2v2H9v2H7v-2H5v-2H3V8H2V4h1V3z"/>'),
    radio: px('<path d="M3 2h2v3h9v9H2V5h1V2zm1 5v5h8V7H4zm2 2h2v2H6V9z"/>'),
    lyrics: px('<path d="M2 3h7v2H2V3zm0 4h6v2H2V7zm0 4h5v2H2v-2zm8-7h4v2h-2v5h-2V4zm-1 6h3v3H9v-3z"/>'),
    eq: px('<path d="M3 2h2v4h2v2H5v6H3V8H1V6h2V2zm4 0h2v8h2v2H9v2H7v-2H5v-2h2V2zm4 0h2v2h2v2h-2v8h-2V6H9V4h2V2z"/>'),
    speaker: px('<path d="M4 1h8v14H4V1zm3 2v2h2V3H7zm0 5v4h2V8H7z"/>'),
    headphones: px('<path d="M4 2h8v2h2v8h-3V7h1V4H4v3h1v5H2V4h2V2z"/>'),
    volumeHigh: px('<path d="M2 5h3l3-3h2v12H8l-3-3H2V5zm9 1h2v4h-2V6zm2-2h2v8h-2V4z"/>'),
    volumeLow: px('<path d="M2 5h3l3-3h2v12H8l-3-3H2V5zm9 1h2v4h-2V6z"/>'),
    volumeMute: px('<path d="M2 5h3l3-3h2v12H8l-3-3H2V5zm9 1h2v2h2v2h-2v2h-2v-2h-1V8h1V6z"/>'),
    activity: px('<path d="M1 8h3V5h2v6h2V3h2v10h2V6h2v2h1v2h-3v-2h-2v5H8V5H6v8H4V8H1z"/>'),
    music: px('<path d="M6 2h8v9h-2V4H8v8H4V9h2V2zm4 7h4v3h-4V9z"/>'),
    album: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm3 4v4h2V6H7z"/>'),
    artist: px('<path d="M6 2h4v4H6V2zM3 8h10v6H3V8z"/>'),
    arrowLeft: px('<path d="M7 2h2v2H7V2zM5 4h2v2H5V4zM3 6h11v4H3V6zm2 4h2v2H5v-2zm2 2h2v2H7v-2z"/>'),
    arrowRight: px('<path d="M7 2h2v2H7V2zm2 2h2v2H9V4zM2 6h11v4H2V6zm7 4h2v2H9v-2zm-2 2h2v2H7v-2z"/>'),
    chevronLeft: px('<path d="M9 2h2v2H9V2zM7 4h2v2H7V4zM5 6h2v4H5V6zm2 4h2v2H7v-2zm2 2h2v2H9v-2z"/>'),
    chevronRight: px('<path d="M5 2h2v2H5V2zm2 2h2v2H7V4zm2 2h2v4H9V6zM7 10h2v2H7v-2zm-2 2h2v2H5v-2z"/>'),
    chevronUp: px('<path d="M7 5h2v2H7V5zM5 7h6v2H5V7zM3 9h10v2H3V9z"/>'),
    chevronDown: px('<path d="M3 5h10v2H3V5zm2 2h6v2H5V7zm2 2h2v2H7V9z"/>'),
    maximize: px('<path d="M2 2h5v2H4v3H2V2zm7 0h5v5h-2V4H9V2zM2 9h2v3h3v2H2V9zm10 0h2v5H9v-2h3V9z"/>'),
    minimize: px('<path d="M2 3h12v10H2V3zm2 2v6h8V5H4zm4 3h4v3H8V8z"/>'),
    close: px('<path d="M2 2h2v2h2v2h4V4h2V2h2v2h-2v2h-2v4h2v2h2v2h-2v-2h-2v-2H6v2H4v2H2v-2h2v-2h2V6H4V4H2V2z"/>'),
    more: px('<path d="M2 7h2v2H2V7zm5 0h2v2H7V7zm5 0h2v2h-2V7z"/>'),
    plus: px('<path d="M7 2h2v5h5v2H9v5H7V9H2V7h5V2z"/>'),
    check: px('<path d="M12 3h2v2h-2V3zm-2 2h2v2h-2V5zM8 7h2v2H8V7zM6 9h2v2H6V9zM4 11h2v2H4v-2zM2 9h2v2H2V9z"/>'),
    sort: px('<path d="M4 2h2v10h2v2H4V2zm6 0h2v12h-2V2zm-2 2h2v2H8V4zm4 6h2v2h-2v-2z"/>'),
    refresh: px('<path d="M4 2h8v2h2v3h-2V4H4v4H2V4h2V2zm0 8h2v2h8V8h2v4h-2v2H4v-2H2v-2h2z"/>'),
    download: px('<path d="M7 2h2v6h3v2h-2v2H6v-2H4V8h3V2zM2 12h12v2H2v-2z"/>'),
    upload: px('<path d="M7 2h2v2h2v2h2v2H9v4H7V8H3V6h2V4h2V2zM2 12h12v2H2v-2z"/>'),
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
    compass: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm5 3l-4 6 6-4-2-2z"/>'),
    globe: px('<path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2zm3 2v8h2V4H7zM4 7v2h8V7H4z"/>'),
    layers: px('<path d="M2 3h12v3H2V3zm0 4h12v3H2V7zm0 4h12v3H2v-3z"/>'),
    moon: px('<path d="M5 2h4v2H7v6h4v2H5v-2H3V4h2V2z"/>'),
    sun: px('<path d="M7 1h2v2H7V1zm0 12h2v2H7v-2zM1 7h2v2H1V7zm12 0h2v2h-2V7zM5 5h6v6H5V5z"/>'),
    palette: px('<path d="M4 2h8v2h2v6h-4v4H4v-2H2V4h2V2zm1 3v2h2V5H5zm4 0v2h2V5H9z"/>'),
    sparkles: px('<path d="M7 1h2v4h4v2H9v4H7V7H3V5h4V1zm4 9h2v2h2v2h-2v2h-2v-2H9v-2h2v-2z"/>'),
    wand: px('<path d="M10 2h4v4h-2v2h-2v2H8v2H6v2H2v-4h2V8h2V6h2V4h2V2z"/>'),
    terminal: px('<path d="M2 3h12v10H2V3zm2 2v6h8V5H4zm1 1h2v2H5V6zm3 3h3v1H8V9z"/>'),
  },
  pluginId
);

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
  unregIcons();
  unregBar();
  unregNp();
  unregApp();
  unregSide();
};
