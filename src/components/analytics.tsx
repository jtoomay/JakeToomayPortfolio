import { GoogleAnalytics } from "@next/third-parties/google";
import { gaMeasurementId } from "@/lib/env";

// Rendered only in the marketing layout so admin traffic is never tracked.
export function Analytics() {
  if (!gaMeasurementId) return null;
  return <GoogleAnalytics gaId={gaMeasurementId} />;
}
