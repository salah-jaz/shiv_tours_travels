import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function TripBuilderPage() {
  return <DeskRoutePage section="Custom Trip Builder" />;
}

export const Route = createFileRoute("/trip-builder")({
  head: () => buildModuleHead("Custom Trip Builder"),
  component: TripBuilderPage,
});
