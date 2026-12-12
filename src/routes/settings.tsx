import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function SettingsPage() {
  return <DeskRoutePage section="Settings" />;
}

export const Route = createFileRoute("/settings")({
  head: () => buildModuleHead("Settings"),
  component: SettingsPage,
});
