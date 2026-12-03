import { createFileRoute } from "@tanstack/react-router";
import { DutySlip } from "@/features/travels/slip";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/duties/$dutyId/slip")({
  head: () =>
    appHead("Digital Duty Slip", "Preview, print, share, and download a digital duty slip."),
  component: Page,
});
function Page() {
  const { dutyId } = Route.useParams();
  return <DutySlip id={dutyId} />;
}
