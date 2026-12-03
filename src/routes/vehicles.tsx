import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "@/features/travels/directories";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/vehicles")({
  head: () => appHead("Vehicles", "Manage fleet registrations, seating, and vehicle details."),
  component: Page,
});
function Page() {
  return <Directory kind="vehicles" />;
}
