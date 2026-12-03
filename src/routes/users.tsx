import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function UsersPage() {
  return <DeskRoutePage section="Users" />;
}

export const Route = createFileRoute("/users")({
  head: () => buildModuleHead("Users"),
  component: UsersPage,
});
