"use client";

import Link from "next/link";
import MessageScreen from "@/components/pixel/MessageScreen";

export default function OfflinePage() {
  return (
    <MessageScreen piece="pawn" title="You're offline" text="No internet right now, and this page isn't on your device yet. Your progress is.">
      <button type="button" onClick={() => location.reload()} className="px-btn w-full">Try again</button>
      <Link href="/" className="px-btn px-btn-secondary w-full">Go to Home</Link>
    </MessageScreen>
  );
}
