# @my-slow-fi/desktop (Electron 45)

A thin shell that loads the `apps/web` build. No UI code lives here.

## Main / preload split

- `src/main.ts` (ESM): windows, the `app://` protocol, IPC handlers, optional services.
  It's the only place with Node and filesystem access. It runs on **Electron's bundled Node
  (24.x for Electron 45)**, not the repo's Node 26, so `@types/node` here is pinned to 24.
  Bump that pin whenever you upgrade Electron.
- `src/preload.cts` (CommonJS → `dist/preload.cjs`): runs **sandboxed**, so it can
  only `require('electron')`. It must not import runtime code from `@my-slow-fi/shared`
  (type imports are fine). It only forwards calls with `ipcRenderer.invoke`.
- Window settings stay `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`.
  **No Node in the renderer.**

## IPC

- Expose APIs only through `contextBridge.exposeInMainWorld('mySlowFi', bridge)`, typed by
  `DesktopBridge` in shared. Never expose `ipcRenderer` itself or a generic "send any channel" function.
- Channel names live in `IPC_CHANNELS` (shared). The preload repeats them as literals typed
  `IpcChannel`, so a typo or rename fails to compile.
- In `main`, **Zod-validate every payload** (schemas in `packages/shared/src/schemas/ipc.ts`)
  and check the sender's origin before acting.
- **Handlers return a `Result` and never throw.** Errors are plain `AppError` objects, so they
  cross IPC unchanged. Put handler bodies in `src/ipc/`.

## Loading the renderer

- Dev: `MY_SLOW_FI_DEV_SERVER_URL` (set by `pnpm dev`) loads the Vite server.
- Prod: `app://bundle/` serves `../web/dist` (or `resources/web` when packaged), with a CSP
  header. Navigation off that origin is blocked; `https` links open in the default browser.

## Optional services

- `src/services/folder-watcher.ts` watches `MY_SLOW_FI_WATCH_DIR` (the Drive-synced folder)
  and sends `storage:changed` to the renderer. It's off unless that env var is set.

## Environment

- `MY_SLOW_FI_API_URL` (default `http://localhost:3000`) is used for the CSP `connect-src`.

## Commands

- `pnpm --filter @my-slow-fi/desktop dev`: compiles, waits for Vite on :5173, launches Electron
- `... build | start | typecheck`
- `... package`: builds web + desktop and runs electron-builder (output in `release/`).
  Not tested yet: electron-builder with pnpm workspace deps may need `node-linker=hoisted`.
