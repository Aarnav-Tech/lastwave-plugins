# Theming LastWave

This page has moved. Everything it covered (the manifest, CSS tokens, `data-lw` hooks, theme scripts, the `LastWave` API, widgets and submitting to the Store) now lives in one up-to-date guide:

**→ [Making plugins for LastWave](./CREATING-PLUGINS.md)**

Two things the old version of this page got wrong, in case you followed it:

- Theme scripts are **not** modules. Don't write `export function activate(api, pluginId)`. Your script runs as the body of a function with `LastWave` and `pluginId` already in scope; `return` a cleanup function at the end. See [How your script runs](./CREATING-PLUGINS.md#how-your-script-runs).
- The queue event is `queueUpdate`, not `queue`. See [Events](./CREATING-PLUGINS.md#events).
