import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "@/features/travels/directories";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/drivers")({
  head: () => appHead("Drivers", "Manage driver contacts, licences, and availability."),
  component: Page,
});
function Page() {
  return <Directory kind="drivers" />;
}
