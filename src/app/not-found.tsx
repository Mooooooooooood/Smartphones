import Notice from "@/components/ui/Notice";
import { LinkButton } from "@/components/ui/controls";

export const metadata = { title: "No page here" };

export default function NotFound() {
  return <Notice title="An empty square" who="gallop" art="world-autumn" action={<LinkButton tone="gold" href="/">Go to Home</LinkButton>}>There is no page at this address.</Notice>;
}
