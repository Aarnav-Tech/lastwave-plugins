// Terminal Log — every track change is "typed" into a green-phosphor shell:
// the command, title, artist/album, real stream format, and a live ASCII progress bar.
// Sandboxed widget: read-only `window.LastWave`, renders into #lw-widget-root.
(function () {
  var root = document.getElementById('lw-widget-root');
  if (!root) return;

  var css = document.createElement('style');
  css.textContent = [
    '#lw-widget-root{height:74px;box-sizing:border-box;padding:6px 10px;border-radius:14px;overflow:hidden;position:relative;',
    'background:#030a05;color:#39ff7a;font:12px/14px Consolas,"Cascadia Mono","Courier New",monospace;',
    'text-shadow:0 0 6px rgba(57,255,122,.45)}',
    '#lw-widget-root::after{content:"";position:absolute;inset:0;pointer-events:none;',
    'background:repeating-linear-gradient(to bottom,transparent 0 2px,rgba(0,0,0,.28) 3px);border-radius:14px}',
    '.tl-line{white-space:pre;overflow:hidden;text-overflow:ellipsis}',
    '.tl-dim{color:#1f9c4b;text-shadow:none}',
    '.tl-cursor{display:inline-block;width:7px;height:12px;margin-left:1px;vertical-align:-2px;background:#39ff7a;animation:tl-blink 1s steps(2) infinite}',
    '@keyframes tl-blink{50%{opacity:0}}',
    '@media (prefers-reduced-motion: reduce){.tl-cursor{animation:none}}'
  ].join('');
  document.head.appendChild(css);

  var lines = [];
  for (var i = 0; i < 4; i++) {
    var l = document.createElement('div');
    l.className = 'tl-line';
    root.appendChild(l);
    lines.push(l);
  }
  var cursor = document.createElement('span');
  cursor.className = 'tl-cursor';

  function fmt(ms) {
    var s = Math.max(0, Math.floor((ms || 0) / 1000));
    return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function spec(t) {
    if (!t) return '';
    var parts = [String(t.codec || 'AUDIO').toUpperCase()];
    if (t.bitDepth > 0) parts.push(t.bitDepth + 'bit');
    if (t.sampleRateHz > 0) parts.push((t.sampleRateHz / 1000).toFixed(t.sampleRateHz % 1000 ? 1 : 0) + 'kHz');
    return parts.join('/');
  }
  function bar(p, width) {
    var n = Math.round(Math.max(0, Math.min(1, p)) * width);
    return '[' + new Array(n + 1).join('#') + new Array(width - n + 1).join('.') + ']';
  }

  // Typewriter queue: [{line, text, dim}]
  var script = [];
  var typing = null;
  var typed = 0;
  var lastTick = 0;
  var progressReady = false;

  function startScript(st) {
    var t = st.currentTrack;
    script = t
      ? [
          { line: 0, text: '$ lastwave now-playing --verbose', dim: true },
          { line: 1, text: '> ' + t.title },
          { line: 2, text: '> ' + t.artist + (t.album ? ' // ' + t.album : '') + '  [' + spec(t) + ']' },
        ]
      : [
          { line: 0, text: '$ lastwave status', dim: true },
          { line: 1, text: '> idle. queue something to begin' },
          { line: 2, text: '' },
        ];
    lines.forEach(function (l) {
      l.textContent = '';
      l.className = 'tl-line';
    });
    progressReady = false;
    typing = null;
    typed = 0;
  }

  function renderProgress(st) {
    if (!progressReady) return;
    var line = lines[3];
    var t = st.currentTrack;
    if (!t) {
      line.textContent = '';
      line.appendChild(cursor);
      return;
    }
    var p = st.durationMs > 0 ? st.positionMs / st.durationMs : 0;
    line.textContent = (st.isPlaying ? 'PLAY ' : 'HOLD ') + bar(p, 14) + ' ' + fmt(st.positionMs) + '/' + fmt(st.durationMs) + ' ';
    line.appendChild(cursor);
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick(now) {
    if (now - lastTick > 22) {
      lastTick = now;
      if (!typing && script.length) {
        typing = script.shift();
        typed = 0;
      }
      if (typing) {
        var el = lines[typing.line];
        typed = reduce ? typing.text.length : Math.min(typing.text.length, typed + 2);
        el.textContent = typing.text.slice(0, typed);
        if (typing.dim) el.className = 'tl-line tl-dim';
        if (typed < typing.text.length) el.appendChild(cursor);
        else typing = null;
      } else if (!progressReady) {
        progressReady = true;
        if (window.LastWave) renderProgress(window.LastWave);
      }
    }
    requestAnimationFrame(tick);
  }

  var api = window.LastWave;
  if (api) {
    startScript(api);
    api.on('trackChange', startScript);
    api.on('progress', renderProgress);
  }
  requestAnimationFrame(tick);
})();
