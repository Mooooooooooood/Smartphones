"use client";

import Notice from "@/components/ui/Notice";
import { Button, LinkButton } from "@/components/ui/controls";

export default function OfflinePage() {
  return (
    <Notice title="You're offline" action={<><Button tone="gold" onClick={() => location.reload()}>Try again</Button><LinkButton href="/">Go to Home</LinkButton></>}>
      There is no internet right now, and this page isn&apos;t on your device yet. Your progress is.
    </Notice>
  );
}
