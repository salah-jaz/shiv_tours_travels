import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function CustomersPage() {
  return <DeskRoutePage section="Customers" />;
}

export const Route = createFileRoute("/customers")({
  head: () => buildModuleHead("Customers"),
  component: CustomersPage,
});
