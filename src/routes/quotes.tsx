import { createFileRoute } from "@tanstack/react-router";

import { DeskRoutePage } from "@/components/DeskWorkspace";
import { PublicQuoteView } from "@/components/PublicQuoteView";
import { buildModuleHead } from "@/lib/desk-modules";

type QuotesSearch = {
  share?: string;
  d?: string;
};

function QuotesPage() {
  const { share, d } = Route.useSearch();
  if (share) {
    return <PublicQuoteView quoteId={share} encodedPayload={d ?? null} />;
  }
  return <DeskRoutePage section="Quotes" />;
}

export const Route = createFileRoute("/quotes")({
  validateSearch: (search: Record<string, unknown>): QuotesSearch => {
    const share = search["share"];
    const d = search["d"];
    return {
      ...(typeof share === "string" && share.trim() ? { share } : {}),
      ...(typeof d === "string" && d.trim() ? { d } : {}),
    };
  },
  head: () => buildModuleHead("Quotes"),
  component: QuotesPage,
});
