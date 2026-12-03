import { createFileRoute } from "@tanstack/react-router";
import { DutyList } from "@/features/travels/duties";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/completed")({
  head: () => appHead("Completed Duties", "Review completed journeys and digital duty records."),
  component: Page,
});
function Page() {
  return <DutyList completed />;
}
