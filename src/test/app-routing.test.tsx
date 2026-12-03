import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

describe("App routing", () => {
  it("matches all core application and auth routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of [
      "/",
      "/login",
      "/register",
      "/duties",
      "/duties/create",
      "/duties/VT-2026-0108",
      "/duties/VT-2026-0108/slip",
      "/drivers",
      "/vehicles",
      "/customers",
      "/completed",
      "/reports",
      "/driver",
    ]) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });
});
