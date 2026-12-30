# Packaging Pawnquest as a native app (Capacitor)

Pawnquest is a fully client-side PWA, so it can be shipped three ways from the
same codebase:

1. **Installable PWA** — host the normal server build (`npm run build && npm start`)
   or any static host; users "Add to Home Screen". Works today.
2. **iOS app** (App Store / TestFlight) — Capacitor shell around the static export.
3. **Android app** (Play Store) — same, via Android Studio / Gradle.

This doc covers 2 and 3. The web layer is identical to the PWA; Capacitor only
provides the native wrapper, splash, and store presence.

## Prerequisites

The repo uses Capacitor 9 (current since 30 November 2026). Checked on 29 December 2026
in the [Capacitor docs](https://capacitorjs.com/docs/getting-started/environment-setup):

- **Both:** Node 24+, the repo installed (`npm install` — Capacitor packages
  are already in `devDependencies`).
- **iOS:** macOS + Xcode 27+. The app needs iOS 16 or later. Packages come through
  Swift Package Manager, so CocoaPods is not needed.
- **Android:** Android Studio with the Android SDK. The app needs Android 8 (API 26) or later.

If the Mac can't run Xcode 27, Capacitor 8 (`npm install -D @capacitor/cli@latest-8
@capacitor/core@latest-8 @capacitor/ios@latest-8 @capacitor/android@latest-8`) works with
Node 22+, Xcode 26+ and iOS 15, and is maintained until 30 May 2027.

## 1. Build the web assets

Capacitor serves a **static export**, not a Node server. Produce it with:

```bash
npm run build:static      # → BUILD_STATIC=1 next build, emits ./out
```

`out/` is a complete static site (every page, the service worker for the
website, the manifest, and all icons). `next.config.ts` switches to `output: "export"`
only when `BUILD_STATIC=1`, so the normal `npm run build` / `npm start` PWA
flow is unchanged.

## 2. Add the native platforms (one-time)

```bash
npx cap add ios
npx cap add android
```

This scaffolds the `ios/` and `android/` projects (both gitignored — they are
generated, not source). `capacitor.config.ts` already points `webDir` at `out`
and sets `appId: app.pawnquest`, `appName: Pawnquest`, and the navy background.

## 3. Sync and open

Every time the web app changes, rebuild and copy the assets into the native
projects:

```bash
npm run cap:sync          # build:static + npx cap sync
```

Then open the platform IDE to run, sign, and archive:

```bash
npx cap open ios          # Xcode  → run on simulator/device, Archive → App Store
npx cap open android      # Android Studio → run / generate signed bundle
```

## 4. Store assets

- App icon: painted by `scripts/art/icon.mjs`. The files in `public/` are for the web; the App
  Store needs one of 1024 px without transparency, which is still to be made.
- Screenshots: `npm run shots` renews the four pictures of the web's install prompt in
  `public/screenshots/`. The App Store sizes are still to be made.
- Store copy: `docs/PRESS.md`.

## Notes

- **Offline:** inside the native app every file comes from the bundle, so it needs no
  service worker, and `src/components/PwaRegister.tsx` leaves it out there. Playing
  with the network off still has to be confirmed in the Simulator.
- **Storage:** all progress lives in IndexedDB (Dexie) on-device — no accounts,
  no network calls, nothing to migrate.
- **Deep links / routing:** `trailingSlash: true` is set for the static target
  so each route resolves as `route/index.html` under the native file server.
- **Status bar / safe areas:** the layout already honours
  `env(safe-area-inset-*)`; `contentInset: "always"` is set for iOS.
