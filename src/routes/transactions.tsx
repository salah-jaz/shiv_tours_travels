import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function TransactionsPage() {
  return <DeskRoutePage section="Transactions" />;
}

export const Route = createFileRoute("/transactions")({
  head: () => buildModuleHead("Transactions"),
  component: TransactionsPage,
});
