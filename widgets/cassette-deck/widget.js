// Cassette Deck — a mixtape whose reels spin while playing and whose tape
// travels from the left reel to the right one as the song progresses.
// Sandboxed widget: read-only `window.LastWave`, renders into #lw-widget-root.
(function () {
  var root = document.getElementById('lw-widget-root');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var css = document.createElement('style');
  css.textContent = [
    '#lw-widget-root{height:74px;box-sizing:border-box;padding:6px 8px;display:flex;align-items:center;gap:10px;',
    'border-radius:14px;background:linear-gradient(135deg,#1b1b22,#0f0f14);color:#f3f1ea;',
    'font:600 11px/1.25 "Segoe UI",system-ui,sans-serif;overflow:hidden}',
    '.cd-svg{flex:none;height:62px;width:98px}',
    '.cd-meta{min-width:0;flex:1;display:flex;flex-direction:column;gap:3px}',
    '.cd-label{white-space:nowrap;overflow:hidden;font-size:12px;font-weight:800;letter-spacing:.2px}',
    '.cd-label span{display:inline-block;padding-right:40px}',
    '.cd-label.scroll span{animation:cd-marquee var(--cd-dur,12s) linear infinite}',
    '@keyframes cd-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}',
    '.cd-sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#b9b6ad;font-weight:600}',
    '.cd-time{font:700 10px/1 Consolas,monospace;color:#8f8b80;letter-spacing:.5px}',
    '@media (prefers-reduced-motion: reduce){.cd-label.scroll span{animation:none}}'
  ].join('');
  document.head.appendChild(css);

  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  // ---- cassette drawing (viewBox 98 x 62) ----
  var svg = svgEl('svg', { viewBox: '0 0 98 62', class: 'cd-svg', 'aria-hidden': 'true' });
  svgEl('rect', { x: 1, y: 1, width: 96, height: 60, rx: 5, fill: '#2a2a33', stroke: '#45454f', 'stroke-width': 1.5 }, svg);
  var sticker = svgEl('rect', { x: 7, y: 6, width: 84, height: 30, rx: 3, fill: '#e94f37' }, svg);
  svgEl('rect', { x: 7, y: 15, width: 84, height: 3, fill: 'rgba(0,0,0,.18)' }, svg);
  svgEl('rect', { x: 22, y: 21, width: 54, height: 12, rx: 6, fill: '#15151b' }, svg);
  // tape packs (radius changes with progress) + reels (rotate)
  var packL = svgEl('circle', { cx: 34, cy: 27, r: 8, fill: '#3b2a1e' }, svg);
  var packR = svgEl('circle', { cx: 64, cy: 27, r: 4, fill: '#3b2a1e' }, svg);
  function reel(cx) {
    var g = svgEl('g', {}, svg);
    svgEl('circle', { cx: cx, cy: 27, r: 4.2, fill: '#ece8dd' }, g);
    for (var i = 0; i < 6; i++) {
      var a = (i * Math.PI) / 3;
      svgEl('rect', { x: cx - 0.6, y: 27 - 3.6, width: 1.2, height: 2.4, fill: '#2a2a33', transform: 'rotate(' + (a * 180) / Math.PI + ' ' + cx + ' 27)' }, g);
    }
    svgEl('circle', { cx: cx, cy: 27, r: 1.2, fill: '#2a2a33' }, g);
    return g;
  }
  var reelL = reel(34);
  var reelR = reel(64);
  svgEl('path', { d: 'M18 61 L24 47 H74 L80 61 Z', fill: '#202028', stroke: '#45454f', 'stroke-width': 1 }, svg);
  [30, 42, 56, 68].forEach(function (x) { svgEl('circle', { cx: x, cy: 54, r: 1.6, fill: '#0c0c10' }, svg); });
  var ledEl = svgEl('circle', { cx: 90, cy: 52, r: 2.2, fill: '#3a3a40' }, svg);

  var meta = document.createElement('div');
  meta.className = 'cd-meta';
  var label = document.createElement('div');
  label.className = 'cd-label';
  var sub = document.createElement('div');
  sub.className = 'cd-sub';
  var time = document.createElement('div');
  time.className = 'cd-time';
  meta.appendChild(label);
  meta.appendChild(sub);
  meta.appendChild(time);
  root.appendChild(svg);
  root.appendChild(meta);

  function fmt(ms) {
    var s = Math.max(0, Math.floor((ms || 0) / 1000));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function safeColor(c) {
    return typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#e94f37';
  }

  var angle = 0;
  var last = 0;
  var lastTitle = null;
  function setLabel(text) {
    if (text === lastTitle) return;
    lastTitle = text;
    label.textContent = '';
    var a = document.createElement('span');
    a.textContent = text;
    label.appendChild(a);
    label.classList.remove('scroll');
    // Marquee only when the title overflows: duplicate it for a seamless loop.
    requestAnimationFrame(function () {
      if (a.scrollWidth > label.clientWidth) {
        var b = a.cloneNode(true);
        label.appendChild(b);
        label.style.setProperty('--cd-dur', Math.max(8, text.length * 0.35) + 's');
        label.classList.add('scroll');
      }
    });
  }

  function render(st) {
    var t = st.currentTrack;
    setLabel(t ? t.title : 'Insert a tape');
    sub.textContent = t ? (t.artist || '') + (t.album ? ' — ' + t.album : '') : 'Press play on LastWave';
    time.textContent = t ? (st.isPlaying ? 'PLAY  ' : 'PAUSE ') + fmt(st.positionMs) + ' / ' + fmt(st.durationMs) : 'STOP  --:--';
    sticker.setAttribute('fill', safeColor(t && t.accentColor));
    ledEl.setAttribute('fill', st.isPlaying ? '#ff3b3b' : '#3a3a40');
    var p = st.durationMs > 0 ? Math.min(1, st.positionMs / st.durationMs) : 0;
    // Tape moves from the supply reel (left) to the take-up reel (right).
    packL.setAttribute('r', (4.5 + 7 * (1 - p)).toFixed(2));
    packR.setAttribute('r', (4.5 + 7 * p).toFixed(2));
  }

  function frame(now) {
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (window.LastWave && window.LastWave.isPlaying) {
      angle = (angle + dt * 220) % 360;
      reelL.setAttribute('transform', 'rotate(' + angle.toFixed(1) + ' 34 27)');
      reelR.setAttribute('transform', 'rotate(' + angle.toFixed(1) + ' 64 27)');
    }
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
