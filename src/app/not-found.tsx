import Link from "next/link";
import MessageScreen from "@/components/pixel/MessageScreen";

export default function NotFound() {
  return (
    <MessageScreen piece="knight" title="An empty square" text="There is no page at this address.">
      <Link href="/" className="px-btn w-full">Go to Home</Link>
    </MessageScreen>
  );
}
