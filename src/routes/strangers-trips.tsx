import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function StrangersTripsPage() {
  return <DeskRoutePage section="Strangers Trips" />;
}

export const Route = createFileRoute("/strangers-trips")({
  head: () => buildModuleHead("Strangers Trips"),
  component: StrangersTripsPage,
});
