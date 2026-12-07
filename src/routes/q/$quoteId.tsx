import { createFileRoute } from "@tanstack/react-router";

import { PublicQuoteView } from "@/components/PublicQuoteView";

function SharedQuoteRoutePage() {
  const { quoteId } = Route.useParams();
  return <PublicQuoteView quoteId={quoteId} />;
}

export const Route = createFileRoute("/q/$quoteId")({
  head: ({ params }) => ({
    meta: [{ title: `Quotation ${params.quoteId} · SHIV Travels` }],
  }),
  component: SharedQuoteRoutePage,
});
