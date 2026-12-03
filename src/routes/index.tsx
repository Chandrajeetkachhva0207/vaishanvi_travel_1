import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/features/travels/dashboard";
import { appHead } from "@/features/travels/model";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () =>
    appHead(
      "Dashboard",
      "Vaishnavi Travels fleet overview, duty schedule, and operating expenses.",
    ),
  component: Dashboard,
});
