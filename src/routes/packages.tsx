import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function PackagesPage() {
  return <DeskRoutePage section="Travel Packages" />;
}

export const Route = createFileRoute("/packages")({
  head: () => buildModuleHead("Travel Packages"),
  component: PackagesPage,
});
