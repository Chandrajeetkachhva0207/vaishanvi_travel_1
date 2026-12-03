import { createFileRoute } from "@tanstack/react-router";
import { DriverDashboard } from "@/features/travels/driver";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/driver")({
  head: () =>
    appHead("Driver Dashboard", "View assigned duties and continue the mobile duty workflow."),
  component: DriverDashboard,
});
