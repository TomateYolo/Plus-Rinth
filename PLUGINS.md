# Plugin / Extension System (Plus-Rinth fork)

This fork adds a dynamic plugin loader on top of the desktop app (`apps/app` + `apps/app-frontend`). It is separate from the built-in feature toggles (Favoris/Panier/Custom Categories) already in the fork — those are hardcoded and controlled via `PLUGIN_REGISTRY` in [apps/app-frontend/src/store/plugins.ts](apps/app-frontend/src/store/plugins.ts). This document covers the **external plugin loader**, i.e. plugins installed by the user at runtime from a `.zip` file, not compiled into the app.

## Plugin format

A plugin is a `.zip` with two files at its root:

```
manifest.json
index.js (or whatever "entry" points to)
```

`manifest.json`:

```json
{
	"id": "hello-plugin",
	"name": "Hello Plugin",
	"description": "...",
	"version": "1.0.0",
	"entry": "index.js"
}
```

`index.js` must have a default export function that receives an API object:

```js
export default function setup(api) {
	// api.vue = the app's Vue instance (plugins have no bundler, so they can't `import 'vue'` themselves)
	// api.registerPage adds a route + sidebar nav entry
	api.registerPage({
		path: '/plugin/hello',
		name: 'hello',
		navLabel: 'Hello Plugin',
		component: /* a Vue component, built with api.vue.h or similar */,
	})
}
```

The API surface is intentionally minimal (`ExtensionApi` in [apps/app-frontend/src/store/extensions.ts](apps/app-frontend/src/store/extensions.ts)) — plugins get no access to instances, accounts, or the filesystem beyond what's explicitly exposed. There is no sandboxing beyond that; this is not a security boundary.

## Install / uninstall flow

1. User picks a `.zip` in the "Ajouter un plugin" flow ([apps/app-frontend/src/pages/Plugins.vue](apps/app-frontend/src/pages/Plugins.vue)).
2. Rust reads `manifest.json` from the zip, validates `id` (alphanumeric + `-`/`_` only, to prevent path traversal), and extracts the zip into `<app-data>/extensions/<id>/`.
3. On every app start, `useExtensionsStore().loadAll()` (called from `App.vue`) scans `extensions/`, reads each `manifest.json`, and loads each plugin's entry file.
4. Uninstall just deletes `extensions/<id>/`.

## Backend (Rust)

- [packages/app-lib/src/state/extensions.rs](packages/app-lib/src/state/extensions.rs) — manifest parsing, zip install/uninstall, entry path resolution
- [packages/app-lib/src/state/dirs.rs](packages/app-lib/src/state/dirs.rs) — `extensions_dir()`
- [packages/app-lib/src/api/extensions.rs](packages/app-lib/src/api/extensions.rs) — async wrappers over the state layer
- [apps/app/src/api/extensions.rs](apps/app/src/api/extensions.rs) — Tauri command bindings (`extensions_list`, `extensions_get_entry_path`, `extensions_install_from_zip`, `extensions_uninstall`)
- Registered in [apps/app/build.rs](apps/app/build.rs) (permissions) and [apps/app/capabilities/plugins.json](apps/app/capabilities/plugins.json) (`extensions:default`)

## Frontend

- [apps/app-frontend/src/helpers/extensions.ts](apps/app-frontend/src/helpers/extensions.ts) — thin `invoke()` wrappers
- [apps/app-frontend/src/store/extensions.ts](apps/app-frontend/src/store/extensions.ts) — Pinia store: loads manifests, dynamically imports each entry file, registers routes via `router.addRoute()`

### How the entry file actually gets executed

A plugin's JS lives on the user's disk, outside the app's build — it can't be `import`-ed statically. The loader instead:

1. Asks Rust for the entry file's absolute path (`extensions_get_entry_path`)
2. Converts it to a `http://asset.localhost/...` URL via Tauri's asset protocol (`convertFileSrc`)
3. Does `import(/* @vite-ignore */ url)` on that URL

This specific approach (asset-protocol URL + dynamic `import()`) was the only one that worked reliably. `blob:` URLs, `data:` URLs, and `new Function()`/`eval` were all tried first and rejected — Tauri appears to hard-strip `'unsafe-eval'` from CSP regardless of config, and WebView2 fails to dynamically `import()` `blob:`/`data:` URLs even when CSP allows them.

**Known limitation:** this loading mechanism does not work under `pnpm app:dev` (Vite dev server) — it fails with "Failed to fetch dynamically imported module", even though the exact same code works in a production build (`pnpm app:build`). Test plugin loading against a built app, not the dev server.

Required `tauri.conf.json` config for this to work:

- `app.security.assetProtocol.scope` must include the extensions dir, e.g. `"$APPDATA/extensions/*/*"`
- `app.security.csp.script-src` must include `asset:` and `http://asset.localhost`
