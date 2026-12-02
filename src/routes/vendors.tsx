import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function VendorsPage() {
  return <DeskRoutePage section="Vendors" />;
}

export const Route = createFileRoute("/vendors")({
  head: () => buildModuleHead("Vendors"),
  component: VendorsPage,
});
