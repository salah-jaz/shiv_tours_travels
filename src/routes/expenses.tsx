import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function ExpensesPage() {
  return <DeskRoutePage section="Expenses" />;
}

export const Route = createFileRoute("/expenses")({
  head: () => buildModuleHead("Expenses"),
  component: ExpensesPage,
});
