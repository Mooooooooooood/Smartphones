"use client";

import "./globals.css";
import ErrorScreen from "./error";

/** Shown when the frame around every screen breaks, so it brings its own page. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body>
        <main className="mx-auto max-w-md px-3.5"><ErrorScreen /></main>
      </body>
    </html>
  );
}
