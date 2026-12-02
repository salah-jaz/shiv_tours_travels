import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function FinancePage() {
  return <DeskRoutePage section="Finance" />;
}

export const Route = createFileRoute("/finance")({
  head: () => buildModuleHead("Finance"),
  component: FinancePage,
});
