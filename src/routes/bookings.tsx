import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { buildModuleHead } from "@/lib/desk-modules";

function BookingsPage() {
  return <DeskRoutePage section="Bookings" />;
}

export const Route = createFileRoute("/bookings")({
  head: () => buildModuleHead("Bookings"),
  component: BookingsPage,
});
