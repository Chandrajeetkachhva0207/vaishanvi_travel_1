import { createFileRoute } from "@tanstack/react-router";
import { DutyList } from "@/features/travels/duties";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/duties/")({
  head: () => appHead("Manage Duties", "Search and manage Vaishnavi Travels duty records."),
  component: DutyList,
});
