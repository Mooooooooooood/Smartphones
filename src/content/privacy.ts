/** An address for questions, shown here and on About. Empty until the owner gives one. */
export const CONTACT = "";

/** Word for word the same as docs/store/PRIVACY.md. The owner approves every change. */
export const PRIVACY: { date: string; parts: [title: string, text: string][] } = {
  date: "30 December 2026",
  parts: [
    ["In short", "Pawnquest collects nothing about you. There is no account, no advertising and no tracking."],
    ["What stays on your device", "Your hero's name, your lessons, puzzles and matches, your coins and what you own, and your settings. They are saved on this device, so that you can go on where you stopped. Nobody else can see them, and we can't either."],
    ["The internet", "The app on an iPhone or iPad carries everything it needs and sends nothing. If you play in a browser, a hosting company delivers the pages and sees your device's internet address, as it does for every website. We don't collect it."],
    ["Copies", "Export in Settings saves your progress as a file. It goes only where you send it. A backup of your whole device, for example in iCloud, can hold the game's data as well."],
    ["What Apple may pass on", "If you have agreed to it in your device's settings, Apple gives us crash reports and general figures about the app. They don't tell us who you are."],
    ["Children", "The game asks for nothing personal, at any age. There is no chat, no contact with other players and no link to other websites. A made-up name for your hero is fine."],
    ["Deleting everything", "Reset all progress, at the end of Settings, deletes it at once. Only the switches for this device stay as they are: sound, music, vibration, letters and time of day. Deleting the app deletes those as well."],
    ["Changes", "If any of this ever changes, this page says so first, with a new date."],
  ],
};
