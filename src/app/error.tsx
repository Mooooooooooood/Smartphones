"use client";

import MessageScreen from "@/components/pixel/MessageScreen";

/** Full page loads instead of Next's retry: a file that failed to load is only fetched again that way. */
export default function ErrorScreen() {
  return (
    <MessageScreen piece="rook" title="This screen broke" text="Sorry, something went wrong here. Your saved progress is safe.">
      <button type="button" onClick={() => location.reload()} className="px-btn w-full">Try again</button>
      <button type="button" onClick={() => location.assign("/")} className="px-btn px-btn-secondary w-full">Go to Home</button>
    </MessageScreen>
  );
}
