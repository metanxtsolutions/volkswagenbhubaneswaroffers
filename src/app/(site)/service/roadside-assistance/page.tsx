import type { Faq } from "@/db/schema";
import { buildMetadata } from "@/lib/seo";
import { Points, ServiceSubpage } from "../_components/service-subpage";

const PATH = "/service/roadside-assistance";

export async function generateMetadata() {
  return buildMetadata({
    path: PATH,
    title: "Volkswagen Roadside Assistance, 24x7 | Volkswagen Bhubaneswar",
    description:
      "Every new Volkswagen comes with 4 years of 24x7 roadside assistance across India through Volkswagen Assistance. What it covers and what to do if your car breaks down.",
  });
}

const FAQS: Faq[] = [
  {
    q: "How long does Volkswagen roadside assistance last?",
    a: "Every new Volkswagen sold in India comes with 4 years of roadside assistance, 24x7 across India, alongside the 4 year or 1,00,000 km warranty.",
  },
  {
    q: "Where do I find the roadside assistance number?",
    a: "The Volkswagen Assistance number is in your owner's documents. Save it in your phone so it is to hand on a long drive.",
  },
  {
    q: "Will they tow my car to Bhanpur?",
    a: "If the car cannot be fixed where it is, Volkswagen Assistance arranges towing to the nearest authorised Volkswagen workshop. In and around Bhubaneswar, tell them you would like it brought to our Bhanpur service centre.",
  },
  {
    q: "What happens after the 4 years?",
    a: "Ask our service team what cover is available for your car once the standard term ends.",
  },
];

export default function RoadsideAssistancePage() {
  return (
    <ServiceSubpage
      path={PATH}
      crumb="Roadside assistance"
      eyebrow="Roadside assistance"
      title="Volkswagen roadside assistance, 24x7"
      answer="Every new Volkswagen sold in India comes with 4 years of roadside assistance through Volkswagen Assistance, available 24x7 across India. If your car breaks down, call the number in your owner's documents: small repairs are handled on the spot, and towing to the nearest authorised Volkswagen workshop is arranged when needed."
      sections={[
        {
          heading: "What does roadside assistance cover?",
          body: (
            <Points
              items={[
                "Help 24x7, anywhere in India, for 4 years on a new Volkswagen",
                "Small repairs on the spot when the problem can be fixed where you are",
                "Towing to the nearest authorised Volkswagen workshop when it cannot",
              ]}
            />
          ),
        },
        {
          heading: "What should I do if my Volkswagen breaks down?",
          body: (
            <ol className="list-decimal space-y-2.5 pl-5">
              <li className="!block">Move to a safe place if you can, switch on the hazard lights and place the warning triangle.</li>
              <li className="!block">Call Volkswagen Assistance with your registration number and exact location.</li>
              <li className="!block">If the car is coming to Bhanpur, call our service team too, so we are ready for it.</li>
            </ol>
          ),
        },
        {
          heading: "Is my car still covered?",
          body: <p>Send us your registration number and we will check the cover against your car&apos;s records. Terms are set by Volkswagen India and are in your owner&apos;s documents.</p>,
        },
      ]}
      steps={[
        { title: "Call Volkswagen Assistance", text: "Share the registration number, your location and what happened." },
        { title: "Help is sent", text: "A small fault is fixed on the spot where possible." },
        { title: "Towing if needed", text: "The car is taken to the nearest authorised Volkswagen workshop, such as our Bhanpur service centre." },
        { title: "Repair and update", text: "Our service advisor inspects the car, explains the repair and keeps you posted." },
      ]}
      faqs={FAQS}
      schema={{ name: "Volkswagen roadside assistance support", serviceType: "Roadside assistance" }}
      related={[
        { href: "/service", label: "All service and after-sales", text: "Repairs, genuine parts, warranty and booking." },
        { href: "/insurance", label: "Car insurance and claims", text: "Renewal quotes and what to do after an accident." },
        { href: "/locations/volkswagen-service-bhanpur", label: "Bhanpur service centre", text: "Address, hours and directions on NH 16." },
      ]}
    />
  );
}
