"use client";

import "./globals.css";
import "@/art/art.css";
import ErrorScreen from "./error";

/** Shown when the frame around every screen breaks, so it brings its own page. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body><main id="app"><ErrorScreen /></main></body>
    </html>
  );
}
