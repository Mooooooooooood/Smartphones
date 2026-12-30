import { Suspense } from "react";
import { Waiting } from "@/components/ui/Notice";
import ReviewScreen from "@/features/play/ReviewScreen";

export default function Page() {
  return (
    <Suspense fallback={<Waiting />}>
      <ReviewScreen />
    </Suspense>
  );
}
