import Link from "next/link";
import type { Faq } from "@/db/schema";
import { buildMetadata } from "@/lib/seo";
import { Points, ServiceSubpage } from "../_components/service-subpage";

const PATH = "/service/service-value-package";

export async function generateMetadata() {
  return buildMetadata({
    path: PATH,
    title: "Volkswagen Service Value Package & 4ever Care | Volkswagen Bhubaneswar",
    description:
      "Prepay your Volkswagen's periodic maintenance at today's prices with the Service Value Package, or extend your warranty with 4ever Care, at Volkswagen Bhubaneswar.",
  });
}

const FAQS: Faq[] = [
  {
    q: "What does the Service Value Package cover?",
    a: "The periodic maintenance listed in your owner's manual for the period of the package you choose, with genuine Volkswagen parts. Repairs outside the maintenance schedule are not part of it.",
  },
  {
    q: "How much does the Service Value Package cost?",
    a: "It depends on your model and the package you choose. Ask our service team and we will give you the current options and prices in writing.",
  },
  {
    q: "Does the package stay with the car if I sell it?",
    a: "Yes. The Service Value Package transfers to the next owner, which can help when you sell the car.",
  },
  {
    q: "What is 4ever Care?",
    a: "Volkswagen's extended warranty, which continues cover after the standard warranty of 4 years or 1,00,000 km ends. It has to be bought before the standard warranty runs out.",
  },
];

export default function ServiceValuePackagePage() {
  return (
    <ServiceSubpage
      path={PATH}
      crumb="Service Value Package"
      eyebrow="Service Value Package"
      title="Prepay your Volkswagen's servicing"
      answer="The Service Value Package is Volkswagen's prepaid maintenance plan. You pay now, at today's prices, for the periodic services in your owner's manual, so later rises in labour and parts prices do not affect those services. It uses genuine parts and transfers to the next owner if you sell the car."
      sections={[
        {
          heading: "How does the Service Value Package work?",
          body: (
            <>
              <p>You choose a package for your model, pay for it once, and each scheduled service it covers is then done without a separate bill for the covered work.</p>
              <Points
                items={[
                  "Covers the periodic maintenance in your owner's manual for the package period",
                  "Priced at today's rates, so later price rises do not apply to the covered services",
                  "Genuine Volkswagen parts, fitted by Volkswagen trained technicians",
                  "Transfers to the next owner if you sell the car",
                ]}
              />
            </>
          ),
        },
        {
          heading: "Is the Service Value Package worth it?",
          body: (
            <p>
              It suits owners who plan to keep the car through the package period and service it on schedule. Ask us for the options for your model and compare them with paying service by service; we quote
              the package prices in writing.
            </p>
          ),
        },
        {
          heading: "What about cover beyond the standard warranty?",
          body: (
            <p>
              A new Volkswagen comes with a 4 year or 1,00,000 km warranty. 4ever Care, Volkswagen&apos;s extended warranty, continues cover after that and has to be bought before the standard warranty
              ends. Ask us for the plans that apply to your car. For breakdowns, see{" "}
              <Link href="/service/roadside-assistance" className="text-vw-cyan-deep underline-offset-4 hover:underline">
                roadside assistance
              </Link>
              .
            </p>
          ),
        },
      ]}
      steps={[
        { title: "Ask for the options", text: "Tell us your model, registration number and kilometres driven, using the form or by phone." },
        { title: "Get a written quote", text: "We share the packages available for your car with their prices and what each covers." },
        { title: "Buy the package", text: "Pay at our service centre or showroom, and keep the package documents with your service booklet." },
        { title: "Service on schedule", text: "Book each covered service when it is due; the covered work is already paid for." },
      ]}
      faqs={FAQS}
      schema={{ name: "Volkswagen Service Value Package", serviceType: "Prepaid car maintenance plan" }}
      related={[
        { href: "/service/periodic-maintenance", label: "Periodic maintenance", text: "What a scheduled Volkswagen service includes." },
        { href: "/service", label: "All service and after-sales", text: "Repairs, genuine parts, warranty and booking." },
        { href: "/locations/volkswagen-service-bhanpur", label: "Bhanpur service centre", text: "Address, hours and directions on NH 16." },
      ]}
    />
  );
}
