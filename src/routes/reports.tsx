import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function ReportsPage() {
  return <DeskRoutePage section="Reports" />;
}

export const Route = createFileRoute("/reports")({
  head: () => buildModuleHead("Reports"),
  component: ReportsPage,
});
