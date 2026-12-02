import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function GroupTripsPage() {
  return <DeskRoutePage section="Strangers Trips" />;
}

export const Route = createFileRoute("/group-trips")({
  head: () => buildModuleHead("Strangers Trips"),
  component: GroupTripsPage,
});
