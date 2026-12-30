import Notice from "@/components/ui/Notice";
import { LinkButton } from "@/components/ui/controls";

export default function NotFound() {
  return <Notice title="An empty square" who="gallop" action={<LinkButton tone="gold" href="/">Go to Home</LinkButton>}>There is no page at this address.</Notice>;
}
