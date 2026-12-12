import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function IncomePage() {
  return <DeskRoutePage section="Income" />;
}

export const Route = createFileRoute("/income")({
  head: () => buildModuleHead("Income"),
  component: IncomePage,
});
