import { createFileRoute } from "@tanstack/react-router";
import { CreateDuty } from "@/features/travels/duties";
import { appHead } from "@/features/travels/model";
export const Route = createFileRoute("/duties/create")({
  head: () =>
    appHead(
      "Create Duty",
      "Create a journey with passenger, driver, vehicle, and schedule details.",
    ),
  component: CreateDuty,
});
