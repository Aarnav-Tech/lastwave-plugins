// Retro Winamp 98 v2.0 — Brownish Espresso & Taupe Bronze Edition (apiVersion: 1)

const PALETTE = {
  chassis: '#baaa94',
  chassisActive: '#cbbca6',
  bevelLight: '#dfd2c0',
  bevelDark: '#4b3d30',
  titleGrad: 'linear-gradient(90deg, #3c2212 0%, #7d4b24 100%)',
  lcdBg: '#110c07',
  lcdTrackBg: '#19120c',
  lcdBorder: '#3b2b1e',
  crtBg: '#0c0805',
  deskBg: '#2b2018',
  amber: '#ffbf57',
  amberSoft: '#d8a567',
  amberDim: '#9f7644',
  greenLed: '#4ce87a',
  ink: '#1e140c',
  selBg: '#573316',
  selFg: '#ffcf6e',
};

const fmt = (sec) => {
  const neg = sec < 0;
  const s = Math.max(0, Math.floor(Math.abs(sec || 0)));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${neg ? '-' : ''}${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

const win98Btn = (label, title, onClick, extraStyle = '') => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = label;
  btn.title = title;
  btn.setAttribute('aria-label', title);
  btn.style.cssText = [
    'height:24px',
    'min-width:25px',
    'padding:0 6px',
    `background:${PALETTE.chassis}`,
    `color:${PALETTE.ink}`,
    'font:700 11px/1 Consolas,monospace',
    `border-top:2px solid ${PALETTE.bevelLight}`,
    `border-left:2px solid ${PALETTE.bevelLight}`,
    `border-right:2px solid ${PALETTE.bevelDark}`,
    `border-bottom:2px solid ${PALETTE.bevelDark}`,
    'cursor:pointer',
    'user-select:none',
    'pointer-events:auto',
    'position:relative',
    'z-index:2',
    'box-sizing:border-box',
    'display:inline-flex',
    'align-items:center',
    'justify-content:center',
    'gap:4px',
    'flex:none',
    extraStyle,
  ].join(';');

  let isLatched = false;
  const applyBevel = (sunken) => {
    btn.style.borderTopColor = sunken ? PALETTE.bevelDark : PALETTE.bevelLight;
    btn.style.borderLeftColor = sunken ? PALETTE.bevelDark : PALETTE.bevelLight;
    btn.style.borderRightColor = sunken ? PALETTE.bevelLight : PALETTE.bevelDark;
    btn.style.borderBottomColor = sunken ? PALETTE.bevelLight : PALETTE.bevelDark;
  };
  btn.setActive = (active, activeColor = PALETTE.selFg, activeBg = PALETTE.selBg) => {
    if (isLatched === Boolean(active)) return;
    isLatched = Boolean(active);
    applyBevel(isLatched);
    btn.style.color = isLatched ? activeColor : PALETTE.ink;
    btn.style.background = isLatched ? activeBg : PALETTE.chassis;
  };
  btn.onpointerdown = (e) => {
    if (e.button === 0) applyBevel(true);
  };
  btn.onpointerup = () => applyBevel(isLatched);
  btn.onpointercancel = () => applyBevel(isLatched);
  btn.onpointerleave = () => applyBevel(isLatched);
  btn.onclick = (e) => {
    e.stopPropagation();
    try {
      onClick(e);
    } catch (err) {
      console.error('[Retro Winamp 98] Button action error:', err);
    }
  };
  return btn;
};

// Reusable Win98 draggable slider (generous 22px hit target + window pointer listeners)
const createWin98Slider = ({ height = 12, fillCss = 'linear-gradient(90deg,#9a6422,#ffbf57)', onCommit, onScrub }) => {
  const hit = document.createElement('div');
  hit.style.cssText = 'position:relative;height:22px;display:flex;align-items:center;cursor:pointer;touch-action:none;user-select:none;box-sizing:border-box;pointer-events:auto;flex:none;';

  const wrap = document.createElement('div');
  wrap.style.cssText = `position:relative;width:100%;height:${height}px;background:${PALETTE.lcdTrackBg};border-top:2px solid ${PALETTE.bevelDark};border-left:2px solid ${PALETTE.bevelDark};border-right:2px solid ${PALETTE.bevelLight};border-bottom:2px solid ${PALETTE.bevelLight};box-sizing:border-box;pointer-events:none;`;

  const fill = document.createElement('div');
  fill.style.cssText = `height:100%;width:0%;background:${fillCss};pointer-events:none;`;

  const thumb = document.createElement('div');
  thumb.style.cssText = `position:absolute;top:-2px;width:10px;height:${height}px;left:0%;transform:translateX(-50%);background:${PALETTE.chassis};border-top:2px solid ${PALETTE.bevelLight};border-left:2px solid ${PALETTE.bevelLight};border-right:2px solid ${PALETTE.bevelDark};border-bottom:2px solid ${PALETTE.bevelDark};pointer-events:none;box-sizing:border-box;`;

  wrap.append(fill, thumb);
  hit.appendChild(wrap);

  let dragging = false;
  let dragRatio = 0;

  const ratioFromEvent = (e) => {
    const rect = wrap.getBoundingClientRect();
    if (!rect.width) return 0;
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  };

  const setRatio = (ratio) => {
    const pct = Math.min(100, Math.max(0, ratio * 100));
    fill.style.width = `${pct}%`;
    thumb.style.left = `${pct}%`;
  };

  const cleanupWindowListeners = () => {
    window.removeEventListener('pointermove', onWindowMove);
    window.removeEventListener('pointerup', onWindowUp);
    window.removeEventListener('pointercancel', onWindowCancel);
  };

  const onWindowMove = (e) => {
    if (!dragging) return;
    dragRatio = ratioFromEvent(e);
    setRatio(dragRatio);
    try {
      onScrub?.(dragRatio, true);
    } catch {
      // Ignore scrub errors.
    }
  };

  const onWindowUp = (e) => {
    if (!dragging) return;
    dragging = false;
    cleanupWindowListeners();
    try {
      if (hit.hasPointerCapture?.(e.pointerId)) {
        hit.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Capture may already be released.
    }
    dragRatio = ratioFromEvent(e);
    setRatio(dragRatio);
    try {
      onScrub?.(dragRatio, false);
      onCommit?.(dragRatio);
    } catch (err) {
      console.error('[Retro Winamp 98] Slider commit error:', err);
    }
  };

  const onWindowCancel = () => {
    if (!dragging) return;
    dragging = false;
    cleanupWindowListeners();
    try {
      onScrub?.(dragRatio, false);
    } catch {
      // Ignore cancel errors.
    }
  };

  hit.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    dragging = true;
    dragRatio = ratioFromEvent(e);
    setRatio(dragRatio);
    try {
      hit.setPointerCapture?.(e.pointerId);
    } catch {
      // Fallback window listeners handle pointer tracking.
    }
    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowCancel);
    try {
      onScrub?.(dragRatio, true);
    } catch {
      // Ignore scrub errors.
    }
  };

  return {
    el: hit,
    setRatio: (r) => {
      if (!dragging) setRatio(r);
    },
    isDragging: () => dragging,
    destroy: cleanupWindowListeners,
  };
};

// Draw Winamp spectrum with warm CRT grid & falling cream peak caps
const drawSpectrumWithPeaks = (ctx, w, h, bins, peaks, barCount) => {
  ctx.fillStyle = PALETTE.crtBg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255, 191, 87, 0.07)';
  for (let y = 4; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }

  const gap = 2;
  const barW = Math.max(2, Math.floor((w - gap * (barCount + 1)) / barCount));
  for (let i = 0; i < barCount; i++) {
    const raw = bins[i] || 0;
    const val = Math.min(1, Math.max(0, raw));
    const barH = val > 0.004 ? Math.max(2, Math.round(val * (h - 6))) : 0;
    peaks[i] = Math.max(val, Math.max(0, (peaks[i] || 0) - 0.025));
    const peakY = Math.max(2, h - 3 - Math.round(peaks[i] * (h - 6)));
    const x = gap + i * (barW + gap);

    for (let segY = h - 3; segY >= h - 3 - barH; segY -= 3) {
      const ratio = (h - 3 - segY) / (h - 6);
      ctx.fillStyle = ratio > 0.78 ? '#ff4d2e' : ratio > 0.45 ? '#ffbf57' : '#58d86b';
      ctx.fillRect(x, segY - 1, barW, 2);
    }

    ctx.fillStyle = '#fff1d6';
    ctx.fillRect(x, peakY, barW, 2);
  }
};

// Draw Retro Warm-Amber Phosphor Oscilloscope
const drawOscilloscope = (ctx, w, h, bins) => {
  ctx.fillStyle = PALETTE.crtBg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255, 191, 87, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  const len = bins.length || 32;
  ctx.strokeStyle = '#ffbf57';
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

// Draw Classic Peak VU / Twin Fire Meter
const drawFireVu = (ctx, w, h, bins, peaks) => {
  ctx.fillStyle = PALETTE.crtBg;
  ctx.fillRect(0, 0, w, h);

  const count = Math.min(16, bins.length || 16);
  const step = Math.max(1, Math.floor((bins.length || 16) / count));
  const barW = Math.max(4, Math.floor((w - 6) / count) - 3);
  for (let i = 0; i < count; i++) {
    const idx = Math.min((bins.length || 1) - 1, i * step);
    const v = Math.min(1, Math.max(0, bins[idx] || 0));
    peaks[i] = Math.max(v, Math.max(0, (peaks[i] || 0) - 0.02));
    const barH = Math.round(v * (h - 8));
    const x = 4 + i * (barW + 3);
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#58d86b');
    grad.addColorStop(0.55, '#ffbf57');
    grad.addColorStop(1, '#ff4d2e');
    ctx.fillStyle = grad;
    ctx.fillRect(x, h - 4 - barH, barW, barH);
    const peakY = Math.max(3, h - 4 - Math.round(peaks[i] * (h - 8)));
    ctx.fillStyle = '#fff1d6';
    ctx.fillRect(x, peakY, barW, 2);
  }
};

// 1. Custom Retro Winamp 2.98 Brownish Player Bar
const unregBar = LastWave.ui.registerPlayerBar(
  {
    id: 'retro-winamp-bar',
    mount(container) {
      container.style.cssText =
        `height:100%;width:100%;background:${PALETTE.chassis};border-top:2px solid ${PALETTE.bevelLight};box-shadow:inset 0 -2px 0 ${PALETTE.bevelDark};display:flex;align-items:center;gap:8px;padding:6px 10px;box-sizing:border-box;font-family:Consolas,monospace;color:${PALETTE.ink};overflow:hidden;`;

      let showRemaining = false;
      let scrubPos = null;

      // Left: Walnut LCD Screen + Peak-Hold Spectrum
      const lcd = document.createElement('div');
      lcd.className = 'rw98-lcd';
      lcd.style.cssText =
        `flex:1 1 280px;min-width:190px;height:64px;background:${PALETTE.lcdBg};border-top:2px solid ${PALETTE.bevelDark};border-left:2px solid ${PALETTE.bevelDark};border-right:2px solid ${PALETTE.bevelLight};border-bottom:2px solid ${PALETTE.bevelLight};padding:6px 10px;display:flex;align-items:center;gap:10px;box-sizing:border-box;overflow:hidden;`;

      const clockWrap = document.createElement('div');
      clockWrap.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;min-width:68px;cursor:pointer;flex:none;';
      clockWrap.title = 'Click to toggle elapsed / remaining time';
      clockWrap.onclick = () => {
        showRemaining = !showRemaining;
        refresh();
      };
      const statusLed = document.createElement('div');
      statusLed.style.cssText = `font-size:9px;font-weight:700;letter-spacing:1px;color:${PALETTE.amberDim};`;
      statusLed.textContent = '■ STOP';
      const timeEl = document.createElement('div');
      timeEl.style.cssText =
        `color:${PALETTE.amber};font-size:20px;font-weight:700;letter-spacing:1px;line-height:1.05;text-shadow:0 0 8px rgba(255,191,87,0.45);`;
      timeEl.textContent = '00:00';
      clockWrap.append(statusLed, timeEl);

      const canvas = document.createElement('canvas');
      canvas.width = 148;
      canvas.height = 46;
      canvas.style.cssText = `width:148px;height:46px;flex:none;background:${PALETTE.crtBg};border:1px solid ${PALETTE.lcdBorder};`;
      const ctx = canvas.getContext('2d');
      const barPeaks = new Array(20).fill(0);
      if (ctx) drawSpectrumWithPeaks(ctx, canvas.width, canvas.height, [], barPeaks, 20);

      const metaWrap = document.createElement('div');
      metaWrap.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;';
      const titleEl = document.createElement('div');
      titleEl.style.cssText =
        `color:${PALETTE.amber};font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`;
      const badgeRow = document.createElement('div');
      badgeRow.style.cssText = `display:flex;align-items:center;gap:6px;font-size:10px;color:${PALETTE.amberSoft};min-width:0;`;
      const specBadge = document.createElement('span');
      specBadge.style.cssText = `padding:1px 4px;border:1px solid #6b4620;background:#24170c;color:${PALETTE.amber};font-weight:700;flex:none;`;
      const subEl = document.createElement('span');
      subEl.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;';
      badgeRow.append(specBadge, subEl);
      metaWrap.append(titleEl, badgeRow);

      lcd.append(clockWrap, canvas, metaWrap);

      // Center: Transport + Draggable Seekbar
      const center = document.createElement('div');
      center.style.cssText = 'flex:0 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;';

      const seekSlider = createWin98Slider({
        height: 11,
        fillCss: 'linear-gradient(90deg,#9a5a18,#ffbf57)',
        onScrub: (ratio, active) => {
          const dur = LastWave.player.getDuration();
          scrubPos = active && dur > 0 ? ratio * dur : null;
          if (scrubPos !== null) {
            timeEl.textContent = showRemaining ? fmt(-(dur - scrubPos)) : fmt(scrubPos);
          }
        },
        onCommit: (ratio) => {
          const dur = LastWave.player.getDuration();
          if (dur > 0) LastWave.player.seek(ratio * dur);
          refresh();
        },
      });
      seekSlider.el.style.width = '100%';

      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:3px;flex-wrap:nowrap;';
      const btnPrev = win98Btn('|<', 'Previous track', () => {
        LastWave.player.previous();
        refresh();
      });
      const btnPlay = win98Btn('▶', 'Play', () => {
        LastWave.player.play();
        refresh();
      });
      const btnPause = win98Btn('||', 'Pause / Resume', () => {
        LastWave.player.togglePlay();
        refresh();
      });
      const btnNext = win98Btn('>|', 'Next track', () => {
        LastWave.player.next();
        refresh();
      });
      const btnShf = win98Btn('SHF', 'Toggle shuffle', () => {
        LastWave.player.toggleShuffle();
        refresh();
      });
      const btnRep = win98Btn('REP', 'Cycle repeat mode', () => {
        LastWave.player.cycleRepeat();
        refresh();
      });
      const btnLike = win98Btn('♥', 'Toggle favorite', () => {
        LastWave.library.toggleLike();
        refresh();
      });
      const btnEq = win98Btn('EQ', 'Toggle Equalizer', () => {
        LastWave.window.toggleRightPanel('eq');
        refresh();
      });
      const btnPl = win98Btn('PL', 'Toggle Queue', () => {
        LastWave.window.toggleRightPanel('queue');
        refresh();
      });
      const btnOut = win98Btn('OUT', 'Audio Output Device', () => {
        LastWave.window.toggleRightPanel('output');
        refresh();
      });
      const btnMini = win98Btn('MIN', 'Mini Player', () => {
        LastWave.window.toggleMiniPlayer();
      });
      const btnNp = win98Btn(
        'CRT DECK',
        'Toggle Retro CRT Deck',
        () => {
          const cur = LastWave.nav.getPath();
          if (cur === '/now-playing' || cur === '/app/retro-deck') {
            LastWave.nav.back();
          } else {
            LastWave.nav.navigate('/now-playing');
          }
          refresh();
        },
        `background:${PALETTE.selBg};color:#f4ead8;`
      );
      btnRow.append(
        btnPrev,
        btnPlay,
        btnPause,
        btnNext,
        btnShf,
        btnRep,
        btnLike,
        btnEq,
        btnPl,
        btnOut,
        btnMini,
        btnNp
      );

      center.append(btnRow, seekSlider.el);

      // Right: Mute + Draggable Volume Bar + %
      const right = document.createElement('div');
      right.style.cssText = 'display:flex;align-items:center;gap:6px;flex:none;';
      const volLabel = document.createElement('span');
      volLabel.style.cssText = 'font-size:11px;font-weight:700;min-width:34px;text-align:right;';

      const volSlider = createWin98Slider({
        height: 11,
        fillCss: 'linear-gradient(90deg,#3da854,#ffbf57)',
        onScrub: (ratio, active) => {
          if (active) {
            volLabel.textContent = `${Math.round(ratio * 100)}%`;
            LastWave.player.setVolume(ratio);
          }
        },
        onCommit: (ratio) => {
          LastWave.player.setVolume(ratio);
          refresh();
        },
      });
      volSlider.el.style.width = '78px';

      const btnMute = win98Btn('MUTE', 'Toggle Mute', () => {
        LastWave.player.toggleMute();
        refresh();
      });
      right.append(btnMute, volSlider.el, volLabel);

      container.append(lcd, center, right);

      const refresh = () => {
        const t = LastWave.player.getCurrentTrack();
        const pos = scrubPos ?? LastWave.player.getPosition();
        const dur = LastWave.player.getDuration();
        const playing = LastWave.player.isPlaying();
        const buffering = LastWave.player.isBuffering();

        statusLed.textContent = buffering
          ? '◌ LOAD'
          : playing
            ? '▶ PLAY'
            : t
              ? '❚❚ PAUSE'
              : '■ STOP';
        statusLed.style.color = playing ? PALETTE.greenLed : buffering ? PALETTE.amber : PALETTE.amberDim;

        timeEl.textContent = showRemaining && dur > 0 ? fmt(-(dur - pos)) : fmt(pos);
        titleEl.textContent = t ? `${t.title} — ${t.artist}` : '*** WINAMP 2.98 · IDLE ***';
        specBadge.textContent = t ? (t.codec || 'AUDIO').toUpperCase() : 'STEREO';
        subEl.textContent = t
          ? `${Math.round((t.sampleRateHz || 44100) / 1000)}kHz · ${fmt(pos)} / ${fmt(dur)}`
          : 'Ready for playback';

        seekSlider.setRatio(dur > 0 ? pos / dur : 0);

        const muted = LastWave.player.isMuted();
        const vRatio = muted ? 0 : LastWave.player.getVolume();
        volSlider.setRatio(vRatio);
        volLabel.textContent = `${Math.round(vRatio * 100)}%`;

        btnPlay.setActive(playing, '#1c1208', '#a8d69a');
        btnPause.setActive(!playing && Boolean(t), '#3b240b', '#e6cf9c');
        btnMute.setActive(muted, '#fff0e6', '#8a2518');
        btnShf.setActive(LastWave.player.getShuffle());

        const rep = LastWave.player.getRepeat();
        btnRep.textContent = rep === 'one' ? 'REP1' : rep === 'all' ? 'REPA' : 'REP';
        btnRep.setActive(rep !== 'off');

        const liked = Boolean(t && LastWave.library.isLiked(t.id));
        btnLike.setActive(liked, '#ffd6de', '#7c1e2e');

        const panel = LastWave.window.getRightPanel?.() || 'none';
        btnEq.setActive(panel === 'eq');
        btnPl.setActive(panel === 'queue');
        btnOut.setActive(panel === 'output');

        const path = LastWave.nav.getPath();
        const inDeck = path === '/now-playing' || path === '/app/retro-deck';
        btnNp.style.background = inDeck ? '#e5a93c' : PALETTE.selBg;
        btnNp.style.color = inDeck ? '#1c1208' : '#f4ead8';
      };

      const unsubSpec = LastWave.player.onSpectrum((frame) => {
        if (!ctx) return;
        drawSpectrumWithPeaks(ctx, canvas.width, canvas.height, frame.bins || [], barPeaks, 20);
      });

      const unsubTrack = LastWave.events.on('trackChange', refresh);
      const unsubPlay = LastWave.events.on('playState', refresh);
      const unsubQueue = LastWave.events.on('queueUpdate', refresh);

      refresh();
      const timer = setInterval(refresh, 400);
      return () => {
        clearInterval(timer);
        seekSlider.destroy();
        volSlider.destroy();
        unsubSpec();
        unsubTrack();
        unsubPlay();
        unsubQueue();
      };
    },
  },
  pluginId
);

// 2. Full-Screen Brownish Retro Winamp CRT Workstation
const mountDeck = (container) => {
  container.style.cssText =
    `height:100%;width:100%;background:${PALETTE.deskBg};display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;font-family:Consolas,monospace;overflow:auto;`;

  const win = document.createElement('div');
  win.style.cssText =
    `width:min(940px,100%);background:${PALETTE.chassis};border-top:2px solid ${PALETTE.bevelLight};border-left:2px solid ${PALETTE.bevelLight};border-right:2px solid ${PALETTE.bevelDark};border-bottom:2px solid ${PALETTE.bevelDark};padding:4px;box-shadow:6px 6px 0 rgba(0,0,0,0.48);`;

  const titleBar = document.createElement('div');
  titleBar.style.cssText =
    `background:${PALETTE.titleGrad};color:#f4ead8;padding:4px 8px;display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:700;`;
  const titleTxt = document.createElement('span');
  titleTxt.textContent = '⚡ WINAMP 2.98 — LASTWAVE STUDIO DECK';
  const titleActions = document.createElement('div');
  titleActions.style.cssText = 'display:flex;gap:3px;';
  const eqBtn = win98Btn('EQ', 'Toggle Equalizer', () => LastWave.window.toggleRightPanel('eq'), 'height:20px;font-size:10px;');
  const qBtn = win98Btn('PL', 'Toggle Queue Drawer', () => LastWave.window.toggleRightPanel('queue'), 'height:20px;font-size:10px;');
  const outBtn = win98Btn('OUT', 'Audio Output Device', () => LastWave.window.toggleRightPanel('output'), 'height:20px;font-size:10px;');
  const miniBtn = win98Btn('MIN', 'Mini Player', () => LastWave.window.toggleMiniPlayer(), 'height:20px;font-size:10px;');
  const closeBtn = win98Btn('X', 'Return Home', () => LastWave.nav.navigate('/home'), 'height:20px;min-width:22px;padding:0;');
  titleActions.append(eqBtn, qBtn, outBtn, miniBtn, closeBtn);
  titleBar.append(titleTxt, titleActions);

  const body = document.createElement('div');
  body.style.cssText = 'padding:14px;display:grid;grid-template-columns:236px 1fr;gap:14px;align-items:stretch;';

  // Left: Sunken Walnut Art Bay + Clickable Winamp Playlist
  const leftCol = document.createElement('div');
  leftCol.style.cssText = 'display:flex;flex-direction:column;gap:10px;min-width:0;';

  const artBox = document.createElement('div');
  artBox.style.cssText =
    `width:236px;height:236px;background:${PALETTE.lcdBg};border-top:2px solid ${PALETTE.bevelDark};border-left:2px solid ${PALETTE.bevelDark};border-right:2px solid ${PALETTE.bevelLight};border-bottom:2px solid ${PALETTE.bevelLight};display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;`;
  const artImg = document.createElement('img');
  artImg.style.cssText = 'width:100%;height:100%;object-fit:cover;display:none;';
  const artEmpty = document.createElement('span');
  artEmpty.style.cssText = `color:${PALETTE.amber};font-size:12px;font-weight:700;`;
  artEmpty.textContent = 'NO DISC LOADED';
  artImg.onerror = () => {
    artImg.style.display = 'none';
    artEmpty.style.display = 'block';
  };
  artBox.append(artImg, artEmpty);

  const playlistBox = document.createElement('div');
  playlistBox.style.cssText =
    `flex:1;min-height:110px;max-height:150px;background:${PALETTE.lcdBg};border-top:2px solid ${PALETTE.bevelDark};border-left:2px solid ${PALETTE.bevelDark};border-right:2px solid ${PALETTE.bevelLight};border-bottom:2px solid ${PALETTE.bevelLight};padding:6px 8px;color:${PALETTE.amberSoft};font-size:11px;display:flex;flex-direction:column;gap:4px;overflow:hidden;`;
  const plHdr = document.createElement('div');
  plHdr.style.cssText = `font-size:9.5px;color:${PALETTE.amberDim};font-weight:700;letter-spacing:1px;flex:none;`;
  plHdr.textContent = 'WINAMP PLAYLIST';
  const plList = document.createElement('div');
  plList.style.cssText = 'flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:2px;';
  playlistBox.append(plHdr, plList);
  leftCol.append(artBox, playlistBox);

  // Right: Walnut LCD + 3-Mode Interactive Analyzer + Draggable Seekbar + Controls
  const right = document.createElement('div');
  right.style.cssText = 'display:flex;flex-direction:column;gap:10px;min-width:0;';

  const lcd = document.createElement('div');
  lcd.className = 'rw98-lcd';
  lcd.style.cssText =
    `background:${PALETTE.lcdBg};border-top:2px solid ${PALETTE.bevelDark};border-left:2px solid ${PALETTE.bevelDark};border-right:2px solid ${PALETTE.bevelLight};border-bottom:2px solid ${PALETTE.bevelLight};padding:12px 14px;color:${PALETTE.amber};`;
  const trackName = document.createElement('div');
  trackName.style.cssText = 'font-size:19px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  const artistName = document.createElement('div');
  artistName.style.cssText = `font-size:12.5px;color:${PALETTE.amberSoft};margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`;
  const clockRow = document.createElement('div');
  clockRow.style.cssText = `font-size:11.5px;color:${PALETTE.amberDim};margin-top:6px;display:flex;justify-content:space-between;`;
  lcd.append(trackName, artistName, clockRow);

  const modes = ['SPECTRUM', 'OSCILLOSCOPE', 'PEAK VU'];
  let modeIdx = 0;
  const specWrap = document.createElement('div');
  specWrap.style.cssText = 'position:relative;cursor:pointer;';
  specWrap.title = 'Click to cycle Spectrum / Oscilloscope / Peak VU';
  const spec = document.createElement('canvas');
  spec.width = 500;
  spec.height = 148;
  spec.style.cssText =
    `width:100%;height:148px;display:block;background:${PALETTE.crtBg};border-top:2px solid ${PALETTE.bevelDark};border-left:2px solid ${PALETTE.bevelDark};border-right:2px solid ${PALETTE.bevelLight};border-bottom:2px solid ${PALETTE.bevelLight};`;
  const modeTag = document.createElement('span');
  modeTag.style.cssText =
    `position:absolute;top:6px;right:8px;font-size:9.5px;font-weight:700;color:${PALETTE.amber};background:rgba(17,12,7,0.78);padding:1px 5px;border:1px solid ${PALETTE.lcdBorder};pointer-events:none;`;
  modeTag.textContent = modes[modeIdx];
  specWrap.append(spec, modeTag);
  const sctx = spec.getContext('2d');
  const deckPeaks = new Array(28).fill(0);
  if (sctx) drawSpectrumWithPeaks(sctx, spec.width, spec.height, [], deckPeaks, 28);

  specWrap.onclick = () => {
    modeIdx = (modeIdx + 1) % modes.length;
    modeTag.textContent = modes[modeIdx];
  };

  let deckScrub = null;
  const deckSeek = createWin98Slider({
    height: 14,
    fillCss: 'linear-gradient(90deg,#9a5a18,#ffbf57)',
    onScrub: (ratio, active) => {
      const dur = LastWave.player.getDuration();
      deckScrub = active && dur > 0 ? ratio * dur : null;
    },
    onCommit: (ratio) => {
      const dur = LastWave.player.getDuration();
      if (dur > 0) LastWave.player.seek(ratio * dur);
    },
  });

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;';
  const dPrev = win98Btn('|< PREV', 'Previous track', () => LastWave.player.previous());
  const dPlayPause = win98Btn('▶ PLAY', 'Play / Pause', () => {
    LastWave.player.togglePlay();
    syncMeta();
  });
  const dNext = win98Btn('>| NEXT', 'Next track', () => LastWave.player.next());
  const dShf = win98Btn('SHF', 'Toggle Shuffle', () => {
    LastWave.player.toggleShuffle();
    syncMeta();
  });
  const dRep = win98Btn('REP', 'Cycle Repeat', () => {
    LastWave.player.cycleRepeat();
    syncMeta();
  });
  const dLike = win98Btn('♥ LIKE', 'Like track', () => {
    LastWave.library.toggleLike();
    syncMeta();
  });
  const dOut = win98Btn('OUT', 'Audio Output Device', () => LastWave.window.toggleRightPanel('output'));
  controls.append(dPrev, dPlayPause, dNext, dShf, dRep, dLike, dOut);

  right.append(lcd, specWrap, deckSeek.el, controls);
  body.append(leftCol, right);
  win.append(titleBar, body);
  container.appendChild(win);

  const rebuildPlaylist = () => {
    const t = LastWave.player.getCurrentTrack();
    const q = LastWave.player.getQueue() || [];
    plHdr.textContent = `WINAMP PLAYLIST · ${q.length} TRACKS`;
    plList.innerHTML = '';

    if (q.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = `color:${PALETTE.amberDim};padding:4px 0;`;
      empty.textContent = 'Queue empty';
      plList.appendChild(empty);
      return;
    }

    const start = Math.max(0, (t ? q.findIndex((x) => x.id === t.id) : 0) - 2);
    const slice = q.slice(start, start + 30);
    for (let i = 0; i < slice.length; i++) {
      const realIdx = start + i;
      const item = slice[i];
      const active = Boolean(t && item.id === t.id);
      const row = document.createElement('button');
      row.type = 'button';
      row.style.cssText = `width:100%;text-align:left;background:${active ? PALETTE.selBg : 'transparent'};color:${active ? PALETTE.selFg : PALETTE.amberSoft};border:0;padding:2px 4px;font:11px/1.3 Consolas,monospace;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none;`;
      row.textContent = `${String(realIdx + 1).padStart(2, '0')}. ${item.title} — ${item.artist}`;
      row.onclick = () => LastWave.player.playAt(realIdx);
      plList.appendChild(row);
    }
  };

  let lastTrackKey = '';
  const syncMeta = () => {
    const t = LastWave.player.getCurrentTrack();
    const pos = deckScrub ?? LastWave.player.getPosition();
    const dur = LastWave.player.getDuration();
    const playing = LastWave.player.isPlaying();

    const trackKey = t ? `${t.id}|${t.artworkUrl || ''}` : '';
    if (trackKey !== lastTrackKey) {
      lastTrackKey = trackKey;
      if (t && t.artworkUrl) {
        artImg.src = t.artworkUrl;
        artImg.style.display = 'block';
        artEmpty.style.display = 'none';
      } else {
        artImg.style.display = 'none';
        artEmpty.style.display = 'block';
      }
      rebuildPlaylist();
    }

    trackName.textContent = t ? t.title : 'Ready — No Track Loaded';
    artistName.textContent = t ? `${t.artist}${t.album ? ' · ' + t.album : ''}` : 'LastWave 98';
    clockRow.textContent = t
      ? `${fmt(pos)} / ${fmt(dur)}   ·   ${(t.codec || 'AUDIO').toUpperCase()} ${t.bitDepth || 16}-bit / ${Math.round((t.sampleRateHz || 44100) / 1000)}kHz`
      : '00:00 / 00:00';
    deckSeek.setRatio(dur > 0 ? pos / dur : 0);

    dPlayPause.textContent = playing ? '❚❚ PAUSE' : '▶ PLAY';
    dPlayPause.setActive(playing, '#1c1208', '#a8d69a');
    dShf.setActive(LastWave.player.getShuffle());
    const rep = LastWave.player.getRepeat();
    dRep.textContent = rep === 'one' ? 'REP1' : rep === 'all' ? 'REPA' : 'REP';
    dRep.setActive(rep !== 'off');
    dLike.setActive(Boolean(t && LastWave.library.isLiked(t.id)), '#ffd6de', '#7c1e2e');

    const panel = LastWave.window.getRightPanel?.() || 'none';
    eqBtn.setActive(panel === 'eq');
    qBtn.setActive(panel === 'queue');
    outBtn.setActive(panel === 'output');
  };

  const unsub = LastWave.player.onSpectrum((frame) => {
    if (!sctx) return;
    if (modeIdx === 1) {
      drawOscilloscope(sctx, spec.width, spec.height, frame.bins || []);
    } else if (modeIdx === 2) {
      drawFireVu(sctx, spec.width, spec.height, frame.bins || [], deckPeaks);
    } else {
      drawSpectrumWithPeaks(sctx, spec.width, spec.height, frame.bins || [], deckPeaks, 28);
    }
  });

  const unsubTrack = LastWave.events.on('trackChange', () => {
    rebuildPlaylist();
    syncMeta();
  });
  const unsubPlay = LastWave.events.on('playState', syncMeta);
  const unsubQueue = LastWave.events.on('queueUpdate', rebuildPlaylist);

  rebuildPlaylist();
  syncMeta();
  const id = setInterval(syncMeta, 400);
  return () => {
    clearInterval(id);
    deckSeek.destroy();
    unsub();
    unsubTrack();
    unsubPlay();
    unsubQueue();
  };
};

// Complete Pixel-Art 16x16 Icon Pack (xmlns included for SVG mask-image rendering)
const px = (d) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges">${d}</svg>`;

const unregIcons = LastWave.ui.registerIconPack(
  {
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
