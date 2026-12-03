import { createFileRoute } from "@tanstack/react-router";
import { DutyDetails } from "@/features/travels/duties";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/duties/$dutyId/")({
  head: () =>
    appHead(
      "Duty Details",
      "Journey details, odometer readings, fuel, expenses, and customer approval.",
    ),
  component: Page,
});
function Page() {
  const { dutyId } = Route.useParams();
  return <DutyDetails id={dutyId} />;
}
