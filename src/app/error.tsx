"use client";

import Notice from "@/components/ui/Notice";
import { Button } from "@/components/ui/controls";

/** Full page loads instead of Next's retry: a file that failed to load is only fetched again that way. */
export default function ErrorScreen() {
  return (
    <Notice
      title="This screen broke"
      who="bramble"
      art="world-snow"
      mood="shock"
      action={
        <>
          <Button tone="gold" onClick={() => location.reload()}>Try again</Button>
          {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full page load on purpose, as said above */}
          <Button onClick={() => location.assign("/")}>Go to Home</Button>
        </>
      }
    >
      Sorry, something went wrong here. Your saved progress is safe.
    </Notice>
  );
}
