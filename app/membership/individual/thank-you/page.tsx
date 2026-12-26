import type { Metadata } from "next";
import { seoPage } from "@/lib/seo-overrides";
import ThankYouPage from "../../_thank-you/ThankYouPage";

export async function generateMetadata(): Promise<Metadata> {
  return seoPage({
    title: "Thank You for Applying: Individual Membership",
    description:
      "Your AAA Individual Membership application has been received. Complete your payment and send your supporting documents to finish your application.",
    path: "/membership/individual/thank-you",
    noindex: true,
  });
}

export default function Page() {
  return <ThankYouPage plan="individual" />;
}
