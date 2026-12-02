import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function OverviewPage() {
  return <DeskRoutePage section="Overview" />;
}

export const Route = createFileRoute("/overview")({
  head: () => buildModuleHead("Overview"),
  component: OverviewPage,
});
