# Now Playing Ambient

Official sandboxed widget (`widget.js`) for LastWave Desktop.

- Runs inside `<iframe sandbox="allow-scripts">` with zero access to the main DOM or Tauri IPC.
- Subscribes to `window.LastWave.on('trackChange' | 'progress', fn)` to render a live ambient glow card, artwork badge, codec telemetry, and progress bar.
