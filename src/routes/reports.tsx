import { createFileRoute } from "@tanstack/react-router";
import { Reports } from "@/features/travels/reports";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/reports")({
  head: () => appHead("Reports", "Review duty expense breakdowns and export reports."),
  component: Reports,
});
