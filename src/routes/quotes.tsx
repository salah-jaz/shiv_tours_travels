import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function QuotesPage() {
  return <DeskRoutePage section="Quotes" />;
}

export const Route = createFileRoute("/quotes")({
  head: () => buildModuleHead("Quotes"),
  component: QuotesPage,
});
