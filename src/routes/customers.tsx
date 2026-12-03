import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "@/features/travels/directories";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/customers")({
  head: () => appHead("Customers", "Manage company contacts and passenger information."),
  component: Page,
});
function Page() {
  return <Directory kind="customers" />;
}
