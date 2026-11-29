// Wavegotchi — a pixel pet that lives on your music.
// Dances while a track plays, falls asleep when you pause, jumps with a "!" on every new
// song, and fills its heart meter the longer you keep listening. Session counters show
// songs heard and minutes listened (kept in memory; the sandbox has no storage).
// Sandboxed widget: read-only `window.LastWave`, renders into #lw-widget-root.
(function () {
  var root = document.getElementById('lw-widget-root');
  if (!root) return;

  var css = document.createElement('style');
  css.textContent = [
    '#lw-widget-root{height:74px;box-sizing:border-box;padding:5px 10px 5px 6px;display:flex;align-items:center;gap:10px;',
    'border-radius:14px;background:linear-gradient(160deg,#20263a,#121520);color:#eef1ff;',
    'font:700 10.5px/1.3 Consolas,"Cascadia Mono",monospace;overflow:hidden}',
    '.wg-screen{flex:none;width:96px;height:64px;border-radius:9px;background:#9bbc0f;',
    'box-shadow:inset 0 0 0 3px #306230,inset 0 0 12px rgba(15,56,15,.45);image-rendering:pixelated}',
    '.wg-meta{min-width:0;flex:1;display:flex;flex-direction:column;gap:3px}',
    '.wg-name{font-size:12px;letter-spacing:.5px}',
    '.wg-mood{color:#a9b3d6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.wg-hearts{letter-spacing:2px;color:#ff6b8b}',
    '.wg-stats{color:#7f89ad}'
  ].join('');
  document.head.appendChild(css);

  var canvas = document.createElement('canvas');
  canvas.className = 'wg-screen';
  canvas.width = 48;
  canvas.height = 32;
  var meta = document.createElement('div');
  meta.className = 'wg-meta';
  function line(cls) {
    var d = document.createElement('div');
    d.className = cls;
    meta.appendChild(d);
    return d;
  }
  var nameEl = line('wg-name');
  var moodEl = line('wg-mood');
  var heartsEl = line('wg-hearts');
  var statsEl = line('wg-stats');
  root.appendChild(canvas);
  root.appendChild(meta);
  nameEl.textContent = 'WAVEGOTCHI';

  var ctx = canvas.getContext && canvas.getContext('2d');
  var C = { bg: '#9bbc0f', light: '#8bac0f', mid: '#306230', dark: '#0f380f' };

  // 12x10 sprites: '#' body, 'o' eye, '-' closed eye, 'm' mouth, '.' empty
  var SPRITES = {
    idle: [
      '....####....',
      '..########..',
      '.##########.',
      '.##o####o##.',
      '.##########.',
      '.####mm####.',
      '..########..',
      '...##..##...',
      '...##..##...',
      '..###..###..',
    ],
    danceA: [
      '....####....',
      '..########..',
      '#.########.#',
      '##o######o##',
      '.##########.',
      '.###mmmm###.',
      '..########..',
      '..##....##..',
      '.##......##.',
      '###......###',
    ],
    danceB: [
      '....####....',
      '..########..',
      '.##########.',
      '.##o####o##.',
      '############',
      '#.###mm###.#',
      '..########..',
      '....####....',
      '...##..##...',
      '...##..##...',
    ],
    sleep: [
      '............',
      '............',
      '....####....',
      '..########..',
      '.##-####-##.',
      '.##########.',
      '.####mm####.',
      '.##########.',
      '..########..',
      '.##########.',
    ],
  };

  function drawSprite(name, ox, oy) {
    var rows = SPRITES[name];
    for (var y = 0; y < rows.length; y++) {
      for (var x = 0; x < rows[y].length; x++) {
        var ch = rows[y][x];
        if (ch === '.') continue;
        ctx.fillStyle = ch === '#' ? C.mid : C.dark;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
  function drawText(str, x, y) {
    // 3x5 micro-font for the few glyphs we need.
    var F = {
      Z: ['###', '..#', '.#.', '#..', '###'],
      z: ['...', '###', '.#.', '#..', '###'],
      '!': ['.#.', '.#.', '.#.', '...', '.#.'],
      n: ['...', '##.', '#.#', '#.#', '#.#'],
    };
    for (var i = 0; i < str.length; i++) {
      var g = F[str[i]];
      if (!g) continue;
      for (var r = 0; r < 5; r++)
        for (var c = 0; c < 3; c++) if (g[r][c] === '#') ctx.fillRect(x + i * 4 + c, y + r, 1, 1);
    }
  }
  function drawNote(x, y) {
    ctx.fillRect(x + 2, y, 1, 4);
    ctx.fillRect(x + 3, y, 2, 1);
    ctx.fillRect(x, y + 3, 2, 2);
  }

  // ---- state ----
  var songs = 0;
  var listenedMs = 0;
  var happiness = 0.35; // 0..1
  var lastTrackId = null;
  var jumpUntil = 0;
  var last = 0;
  var notes = [];

  function onTrack(st) {
    var id = st.currentTrack ? st.currentTrack.id : null;
    if (id && id !== lastTrackId) {
      songs += 1;
      jumpUntil = performance.now() + 900;
      happiness = Math.min(1, happiness + 0.06);
    }
    lastTrackId = id;
  }

  function hearts(h) {
    var full = Math.round(h * 5);
    // Plain block glyphs (U+25A0/25A1): heart symbols render as colour emoji on Windows.
    return 'LOVE ' + new Array(full + 1).join('■') + new Array(5 - full + 1).join('□');
  }

  function frame(now) {
    var dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    last = now;
    var api = window.LastWave;
    var playing = Boolean(api && api.isPlaying);
    var t = api && api.currentTrack;
    if (playing) {
      listenedMs += dt * 1000;
      happiness = Math.min(1, happiness + dt * 0.004);
    } else {
      happiness = Math.max(0.1, happiness - dt * 0.0015);
    }

    if (ctx) {
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, 48, 32);
      ctx.fillStyle = C.light;
      ctx.fillRect(0, 28, 48, 4); // floor
      var jumping = now < jumpUntil;
      var beat = Math.floor(now / 260) % 2;
      var bob = jumping ? -Math.round(Math.sin(((jumpUntil - now) / 900) * Math.PI) * 6) : 0;
      if (jumping) {
        drawSprite('danceA', 18, 18 + bob);
        ctx.fillStyle = C.dark;
        drawText('!', 33, 6 + bob);
      } else if (playing) {
        drawSprite(beat ? 'danceA' : 'danceB', 18 + (beat ? -1 : 1), 18 - beat);
        if (Math.random() < dt * 2.2) notes.push({ x: 8 + Math.random() * 30, y: 24, life: 1 });
      } else if (t) {
        drawSprite('sleep', 18, 18);
        ctx.fillStyle = C.dark;
        var zz = Math.floor(now / 600) % 3;
        drawText(zz === 0 ? 'z' : zz === 1 ? 'zZ' : 'zZz', 31, 6);
      } else {
        drawSprite('idle', 18, 18);
      }
      // rising music notes
      ctx.fillStyle = C.dark;
      for (var i = notes.length - 1; i >= 0; i--) {
        var n = notes[i];
        n.y -= dt * 9;
        n.life -= dt * 0.6;
        if (n.life <= 0 || n.y < 1) notes.splice(i, 1);
        else drawNote(Math.round(n.x), Math.round(n.y));
      }
    }

    moodEl.textContent = !t
      ? 'waiting for music...'
      : now < jumpUntil
        ? 'new song!! ' + t.title
        : playing
          ? 'vibing to ' + t.artist
          : 'napping... press play';
    heartsEl.textContent = hearts(happiness);
    statsEl.textContent = songs + (songs === 1 ? ' song' : ' songs') + ' · ' + Math.floor(listenedMs / 60000) + ' min';
    requestAnimationFrame(frame);
  }

  var api = window.LastWave;
  if (api) {
    onTrack(api);
    api.on('trackChange', onTrack);
  }
  requestAnimationFrame(frame);
})();
