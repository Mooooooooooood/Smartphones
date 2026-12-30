import type { CapacitorConfig } from "@capacitor/cli";

/** The native shell around the static export (`out/`). Runbook: docs/PACKAGING.md. */
const config: CapacitorConfig = {
  appId: "app.pawnquest",
  appName: "Pawnquest",
  webDir: "out",
  backgroundColor: "#120e2a", // the night behind the first screen
  ios: { allowsLinkPreview: false },
  plugins: { SystemBars: { style: "DARK" } }, // light figures on a dark sky
};

export default config;
