(function () {
  const api = window.LastWave;
  const root = document.getElementById('lw-widget-root');
  if (!api || !root) return;

  root.innerHTML = `
    <div id="card" style="
      position: relative;
      overflow: hidden;
      border-radius: 14px;
      padding: 12px 14px;
      background: rgba(255, 255, 255, 0.04);
      border-top: 1px solid rgba(255, 255, 255, 0.12);
      border-bottom: 1px solid rgba(0, 0, 0, 0.35);
      color: #f5f4f0;
      font-family: system-ui, -apple-system, sans-serif;
    ">
      <div id="glow" style="
        position: absolute;
        inset: -30px;
        opacity: 0.25;
        filter: blur(26px);
        pointer-events: none;
      "></div>
      <div style="position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 10px;">
        <div style="min-width: 0; flex: 1;">
          <div id="title" style="font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Idle</div>
          <div id="artist" style="font-size: 11px; opacity: 0.72; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Waiting for playback</div>
        </div>
        <span id="badge" style="
          font-size: 10px;
          font-weight: 700;
          padding: 3px 7px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.1);
          flex-shrink: 0;
        ">—</span>
      </div>
      <div style="position: relative; z-index: 1; margin-top: 9px; height: 3px; border-radius: 999px; background: rgba(255,255,255,0.12); overflow: hidden;">
        <div id="bar" style="height: 100%; width: 0%; background: #f5f4f0; transition: width 160ms linear;"></div>
      </div>
    </div>
  `;

  const titleEl = document.getElementById('title');
  const artistEl = document.getElementById('artist');
  const badgeEl = document.getElementById('badge');
  const glowEl = document.getElementById('glow');
  const barEl = document.getElementById('bar');

  function render() {
    const t = api.currentTrack;
    titleEl.textContent = t ? t.title : 'Nothing Playing';
    artistEl.textContent = t ? t.artist : 'Play a track to activate ambient telemetry';
    badgeEl.textContent = t
      ? `${t.codec || 'AUDIO'} ${t.bitDepth || 16}/${Math.round((t.sampleRateHz || 48000) / 1000)}`
      : 'IDLE';
    const accent = t?.accentColor || '#7c9bff';
    glowEl.style.background = `radial-gradient(circle at 20% 20%, ${accent}, transparent 70%)`;
    barEl.style.background = accent;
    const pct = api.durationMs > 0 ? Math.min(100, Math.max(0, (api.positionMs / api.durationMs) * 100)) : 0;
    barEl.style.width = `${pct.toFixed(1)}%`;
  }

  render();
  api.on('trackChange', render);
  api.on('progress', render);
})();
