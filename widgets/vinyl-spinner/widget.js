// Vinyl Spinner — a record that spins at 33⅓ while playing (slowing to a stop on pause),
// with the album art as its centre label and a tonearm that tracks inward with progress.
// Sandboxed widget: read-only `window.LastWave`, renders into #lw-widget-root.
(function () {
  var root = document.getElementById('lw-widget-root');
  if (!root) return;

  var css = document.createElement('style');
  css.textContent = [
    '#lw-widget-root{height:74px;box-sizing:border-box;padding:5px 10px 5px 6px;display:flex;align-items:center;gap:10px;',
    'border-radius:14px;background:radial-gradient(120% 140% at 0% 50%,var(--vs-glow,#3b2a55) 0%,#111016 60%);',
    'color:#f4f2fb;font:600 11px/1.25 "Segoe UI",system-ui,sans-serif;overflow:hidden}',
    '.vs-deck{position:relative;flex:none;width:64px;height:64px}',
    '.vs-disc{position:absolute;inset:0;border-radius:50%;will-change:transform;',
    'background:repeating-radial-gradient(circle,#141418 0 1.2px,#1d1d23 1.2px 2.4px);',
    'box-shadow:0 2px 8px rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.06)}',
    '.vs-disc::after{content:"";position:absolute;inset:0;border-radius:50%;',
    'background:conic-gradient(from 30deg,transparent 0 40deg,rgba(255,255,255,.14) 60deg,transparent 80deg 220deg,rgba(255,255,255,.1) 240deg,transparent 260deg)}',
    '.vs-label{position:absolute;inset:19px;border-radius:50%;background:#c9b6ff center/cover no-repeat;box-shadow:0 0 0 2px #0d0d10}',
    '.vs-hole{position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px;border-radius:50%;background:#0d0d10}',
    '.vs-arm{position:absolute;right:-6px;top:-2px;width:8px;height:48px;transform-origin:4px 4px;transition:transform .6s ease}',
    '.vs-arm::before{content:"";position:absolute;left:2px;top:0;width:4px;height:4px;border-radius:50%;background:#d8d8e0}',
    '.vs-arm::after{content:"";position:absolute;left:3px;top:3px;width:2px;height:40px;background:linear-gradient(#d8d8e0,#8d8d99);border-radius:1px;',
    'box-shadow:-1px 40px 0 1px #d8d8e0}',
    '.vs-meta{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}',
    '.vs-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12.5px;font-weight:800}',
    '.vs-artist{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#bdb8cf}',
    '.vs-row{display:flex;align-items:center;gap:6px;margin-top:2px}',
    '.vs-bar{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden}',
    '.vs-fill{height:100%;width:0;background:var(--vs-accent,#c9b6ff)}',
    '.vs-time{font:700 10px/1 Consolas,monospace;color:#9c97b0}',
    '.vs-rpm{font:800 9px/1 Consolas,monospace;color:var(--vs-accent,#c9b6ff);letter-spacing:.6px}'
  ].join('');
  document.head.appendChild(css);

  function div(cls, parent) {
    var n = document.createElement('div');
    n.className = cls;
    if (parent) parent.appendChild(n);
    return n;
  }

  var deck = div('vs-deck', root);
  var disc = div('vs-disc', deck);
  var label = div('vs-label', disc);
  div('vs-hole', disc);
  var arm = div('vs-arm', deck);
  var meta = div('vs-meta', root);
  var title = div('vs-title', meta);
  var artist = div('vs-artist', meta);
  var row = div('vs-row', meta);
  var rpm = div('vs-rpm', row);
  var bar = div('vs-bar', row);
  var fill = div('vs-fill', bar);
  var time = div('vs-time', row);

  function fmt(ms) {
    var s = Math.max(0, Math.floor((ms || 0) / 1000));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function safeColor(c) {
    return typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#c9b6ff';
  }
  function safeUrl(u) {
    return typeof u === 'string' && /^https?:\/\//i.test(u) ? u.replace(/["\\()]/g, '') : '';
  }

  var lastArt = null;
  function render(st) {
    var t = st.currentTrack;
    title.textContent = t ? t.title : 'Drop the needle';
    artist.textContent = t ? t.artist + (t.album ? ' · ' + t.album : '') : 'Nothing on the platter';
    time.textContent = t ? fmt(st.positionMs) : '0:00';
    var p = st.durationMs > 0 ? Math.min(1, st.positionMs / st.durationMs) : 0;
    fill.style.width = (p * 100).toFixed(2) + '%';
    // Arm rests off the record when stopped, then sweeps 18deg -> 38deg across the grooves.
    arm.style.transform = 'rotate(' + (t ? 18 + 20 * p : 0).toFixed(2) + 'deg)';
    var accent = safeColor(t && t.accentColor);
    root.style.setProperty('--vs-accent', accent);
    root.style.setProperty('--vs-glow', /^#[0-9a-f]{6}$/i.test(accent) ? accent + '55' : '#3b2a55');
    var art = safeUrl(t && t.artworkUrl);
    if (art !== lastArt) {
      lastArt = art;
      label.style.backgroundImage = art ? 'url("' + art + '")' : 'none';
    }
  }

  // Spin with inertia: spins up on play, coasts down on pause.
  var angle = 0;
  var speed = 0; // deg/s
  var last = 0;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(now) {
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    var target = window.LastWave && window.LastWave.isPlaying ? 200 : 0; // 33 1/3 rpm = 200 deg/s
    speed += (target - speed) * Math.min(1, dt * (target ? 2.5 : 1.2));
    if (!reduce) {
      angle = (angle + speed * dt) % 360;
      disc.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
    }
    rpm.textContent = (speed / 6).toFixed(1) + ' RPM';
    requestAnimationFrame(frame);
  }

  var api = window.LastWave;
  if (api) {
    render(api);
    api.on('progress', render);
    api.on('trackChange', render);
  }
  requestAnimationFrame(frame);
})();
