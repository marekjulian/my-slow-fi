# @my-slow-fi/web (Ionic 9 + React 19 + Vite 8)

One SPA for the browser and for the Electron renderer.

## Ionic patterns

- Every routed page renders `<Page title>` (`src/components/Page.tsx`), which wraps
  `IonPage` + header + `IonContent`. Ionic keeps previous pages mounted, so don't rely on
  unmount for cleanup.
- Routing: `IonReactHashRouter` + `IonRouterOutlet` with React Router 7 `element` routes in
  `src/App.tsx`. **Use the hash router.** It's what works under Electron's `app://` and
  file-based loads. Add a page to `PAGES` (menu) and to the outlet.
- Use Ionic components (`IonList`, `IonItem`, `IonCard`, `IonInput`, ...) before writing custom CSS.
  Theme variables go in `src/theme.css`.
- Desktop-first layout: `IonSplitPane` with a side menu.

## Data fetching

- All API calls go through typed hooks in `src/api/hooks.ts`, built on `apiRequest` in
  `src/api/client.ts`, which validates responses with the **shared Zod schemas**. Don't call
  `fetch` from components, and don't redeclare response types.
- **Hooks resolve to a `Result`; they don't throw.** In components:
  `!data ? <Loading/> : !data.ok ? <ErrorNotice error={data.error}/> : ...render data.value`.
  Check `ok` before touching `value`.
- `NOT_IMPLEMENTED` errors show as "coming soon" notices (`ErrorNotice`), not failures.
- Invalidate React Query keys after a successful mutation (`if (result.ok) ...`).

## Money in the UI

- Parse inputs with `parseMoneyToCents` / `parsePercentToBps`; display with `formatCents`
  (all from `@my-slow-fi/shared`). No `parseFloat`, no `/ 100`.
- No financial calculations in components: call the API (which calls fi-engine).

## Platform adapter

- Anything platform-specific goes behind an interface in `src/platform/` and is chosen in
  `src/platform/index.ts`. Today that's `FileSource`, with `web-file-source.ts`,
  `electron-file-source.ts` and the `mobile-file-source.ts` stub.
- Components call `getFileSource()`, never `window.mySlowFi` directly.
- The Electron bridge type is `DesktopBridge` from shared; it's declared on `window` in
  `src/platform/index.ts`.

## No mobile code yet

`capacitor.config.ts` is kept for later, but **don't run `cap add`, don't create `ios/` or
`android/`, and don't add Capacitor plugins** unless asked.

## Config

- `vite.config.ts`: `base: './'` (needed for Electron) and the `@my-slow-fi/source` resolve
  condition, so workspace packages are used from source with no build step.
- `VITE_API_URL` (default `http://localhost:3000`). Copy `.env.example` to `.env.local`.

## Commands

`pnpm --filter @my-slow-fi/web dev | build | test | typecheck`
