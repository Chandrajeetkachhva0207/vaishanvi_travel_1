import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/features/travels/auth-pages";
import { appHead } from "@/features/travels/model";

export const Route = createFileRoute("/register")({
  head: () => appHead("Register", "Create a Vaishnavi Travels driver account."),
  component: RegisterPage,
});
