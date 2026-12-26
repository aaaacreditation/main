import type { Metadata } from "next";
import { seoPage } from "@/lib/seo-overrides";
import ThankYouPage from "../../_thank-you/ThankYouPage";

export async function generateMetadata(): Promise<Metadata> {
  return seoPage({
    title: "Thank You for Applying: Organizational Membership",
    description:
      "Your AAA Organizational Membership application has been received. Complete your payment and send your supporting documents to finish your application.",
    path: "/membership/organizational/thank-you",
    noindex: true,
  });
}

export default function Page() {
  return <ThankYouPage plan="organizational" />;
}
