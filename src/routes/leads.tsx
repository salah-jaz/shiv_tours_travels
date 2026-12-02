import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function LeadsPage() {
  return <DeskRoutePage section="Leads" />;
}

export const Route = createFileRoute("/leads")({
  head: () => buildModuleHead("Leads"),
  component: LeadsPage,
});
