import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/features/travels/auth-pages";
import { appHead } from "@/features/travels/model";

export const Route = createFileRoute("/login")({
  head: () => appHead("Sign In", "Sign in to Vaishnavi Travels duty management."),
  component: LoginPage,
});
