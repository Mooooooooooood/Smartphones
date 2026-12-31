# The iPhone and iPad app

The game is a static website. [Capacitor](https://capacitorjs.com/docs) puts its files into an iPhone
app: nothing is loaded from the internet, there is no browser bar, and the phone's own motor does the
vibrations. The project lies in `ios/` and belongs to the repository; the game's files are copied into
it and don't.

## What a Mac needs

Checked on 30 December 2026.

- **Xcode 27** or newer, **Node 24** or newer. No CocoaPods: packages come through Swift Package Manager.
- The app needs iOS 16 or later.
- Running it in the Simulator needs no Apple account. A real phone needs an Apple ID in Xcode. TestFlight
  and the App Store need a paid developer account.

A Mac that can't run Xcode 27 can use Capacitor 8 with Xcode 26 (`npm install -D @capacitor/{cli,core,ios}@latest-8`).
That is untested here, and Capacitor 8 is maintained until 30 May 2027.

## Run it

```bash
npm ci
npm run cap:sync -- ios     # builds the game, copies it into ios/, connects the plugins
npx cap open ios            # opens Xcode: choose a device, press Run
```

`cap:sync` has to run again after every change of the game and after every `npm ci`, because it also
writes into the plugins under `node_modules`.

For a real phone: in Xcode, target "App", "Signing & Capabilities", choose your team. Do the same for the
target "Tests" if you want to run the tests there.

## Check it

```bash
npm run check:iphone              # four devices in the Simulator: smallest and largest iPhone, folding one, iPad
npm run check:iphone -- offline   # the first two, and a second time with every web address out of reach (asks for the Mac's password)
npm run check:iphone -- smallest archive   # also builds the app for real iPhones, unsigned: shows that it can be built, installs nothing
```

On the smallest iPhone the same run plays the website in Safari, with its server and without.
GitHub runs all of it on every pull request (`.github/workflows/iphone.yml`, a fresh Mac for each device) and keeps the
pictures for 30 days. What only a phone in the hand can tell is in [`QA_CHECKLIST.md`](QA_CHECKLIST.md).

## Store pictures

`npm run shots` takes them from the running game, eight for each size that App Store Connect asks for, into
[`store/pictures/`](store/pictures/). What stands on them is written in `scripts/storePictures.mts`. Take them again
after every change that one of them shows; `npm run test:store` compares sizes and texts.

## What was changed in Capacitor's template

| File | Why |
|---|---|
| `ios/App/App/CapacitorView.swift` | Every page of the game is a folder with an `index.html`. Capacitor's own router would answer a reload of `/profile/` with the start page. And a small plugin does two things a web view can't: it keeps a copy of the progress in a file of the app's own, because [iOS may empty a web view's storage](https://capacitorjs.com/docs/guides/storage) when the phone runs out of space, and it opens Apple's share sheet for a backup, which the web view refused on every device |
| `capacitor.config.ts` | The night colour behind the first screen, light figures in the status bar, no previews on long presses |
| `Assets.xcassets` | Icon and launch picture, painted by `node scripts/art/build.mjs icons` |
| `ios/App/Tests/PlayTests.swift` | The test that plays the app |

`npx cap add ios` must not be run again: it would replace these files.

## Not done yet

- A version for Android. `@capacitor/android` is installed, but there is no `android/` folder, and nobody has tried it. It needs its own `ProgressCopy` plugin (see above): without one, an export, a reset or an import reports a failure.
- Signing, TestFlight and the store page: they need the owner's Apple account.
