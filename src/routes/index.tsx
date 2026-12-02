import { createFileRoute } from "@tanstack/react-router";

import { App, DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

export { App };

function OverviewIndexPage() {
  return <DeskRoutePage section="Overview" />;
}

export const Route = createFileRoute("/")({
  head: () => buildModuleHead("Overview"),
  component: OverviewIndexPage,
});
