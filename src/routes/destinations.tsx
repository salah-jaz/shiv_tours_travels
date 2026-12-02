import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function DestinationsPage() {
  return <DeskRoutePage section="Destinations" />;
}

export const Route = createFileRoute("/destinations")({
  head: () => buildModuleHead("Destinations"),
  component: DestinationsPage,
});
