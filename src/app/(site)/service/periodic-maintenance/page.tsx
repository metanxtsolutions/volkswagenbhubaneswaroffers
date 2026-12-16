import Link from "next/link";
import type { Faq } from "@/db/schema";
import { buildMetadata } from "@/lib/seo";
import { Points, ServiceSubpage } from "../_components/service-subpage";

const PATH = "/service/periodic-maintenance";

export async function generateMetadata() {
  return buildMetadata({
    path: PATH,
    title: "Volkswagen Periodic Service in Bhubaneswar | Volkswagen Bhubaneswar",
    description:
      "Book a Volkswagen periodic service at our Bhanpur service centre on NH 16: the maintenance your owner's manual schedules, by Volkswagen trained technicians with genuine parts.",
  });
}

const FAQS: Faq[] = [
  {
    q: "Are the first services on a new Volkswagen free?",
    a: "Yes. Every new Volkswagen sold in India comes with three free services. Your service booklet shows when each one falls due.",
  },
  {
    q: "How do I know which service my car needs next?",
    a: "Your owner's manual sets the service interval for your model, by time or kilometres, whichever comes first. Share your registration number when you book and our service advisor will tell you which service is due.",
  },
  {
    q: "How long does a periodic service take?",
    a: "It depends on the service due and the work found during the inspection. Our service advisor gives you an expected time when confirming the booking, and calls if anything changes.",
  },
  {
    q: "Can I pay for future services in advance?",
    a: "Yes, with the Service Value Package, a prepaid plan that covers the periodic maintenance in your owner's manual at today's prices.",
  },
];

export default function PeriodicMaintenancePage() {
  return (
    <ServiceSubpage
      path={PATH}
      crumb="Periodic maintenance"
      eyebrow="Periodic maintenance"
      title="Volkswagen periodic service in Bhubaneswar"
      answer="A Volkswagen periodic service at our Bhanpur service centre follows the schedule in your owner's manual: the oil and filter changes, inspections and checks your model needs at that interval, done by Volkswagen trained technicians with genuine parts. The first three services on a new Volkswagen are free."
      sections={[
        {
          heading: "How often does a Volkswagen need a service?",
          body: (
            <p>
              The interval is set by Volkswagen for each model and engine, by time or kilometres, whichever comes first, and it is printed in your owner&apos;s manual and service booklet. Servicing on time keeps the
              record of work done to Volkswagen&apos;s schedule, which matters for the warranty and at resale.
            </p>
          ),
        },
        {
          heading: "What is included in a periodic service?",
          body: (
            <>
              <p>The exact list depends on which service is due. A periodic service covers:</p>
              <Points
                items={[
                  "The jobs listed for that service in your owner's manual",
                  "Oil, filter and fluid changes where the schedule calls for them",
                  "Inspection of brakes, tyres, suspension, lights and fluid levels",
                  "A report on anything that needs attention, with an estimate before extra work is done",
                ]}
              />
            </>
          ),
        },
        {
          heading: "Do you use genuine Volkswagen parts?",
          body: <p>Yes. Our workshop fits genuine Volkswagen parts, and the work is done to Volkswagen India&apos;s processes by Volkswagen trained technicians.</p>,
        },
        {
          heading: "Can I prepay for my services?",
          body: (
            <p>
              Yes. The{" "}
              <Link href="/service/service-value-package" className="text-vw-cyan-deep underline-offset-4 hover:underline">
                Service Value Package
              </Link>{" "}
              covers the periodic maintenance in your owner&apos;s manual at today&apos;s prices, and transfers to the next owner if you sell.
            </p>
          ),
        },
      ]}
      steps={[
        { title: "Book your slot", text: "Use the form on this page, call or WhatsApp our service team with your model and registration number." },
        { title: "We confirm", text: "Our service advisor calls to confirm the date and time and the service that is due." },
        { title: "Inspection and estimate", text: "We inspect the car when you drop it off and explain anything beyond the scheduled work before doing it." },
        { title: "Handover", text: "We explain the work done and the next service due when you collect the car." },
      ]}
      faqs={FAQS}
      schema={{ name: "Volkswagen periodic maintenance", serviceType: "Periodic car maintenance" }}
      related={[
        { href: "/service", label: "All service and after-sales", text: "Repairs, genuine parts, warranty and the Bhanpur service centre." },
        { href: "/service/service-value-package", label: "Service Value Package", text: "Prepay your periodic services at today's prices." },
        { href: "/locations/volkswagen-service-bhanpur", label: "Bhanpur service centre", text: "Address, hours and directions on NH 16." },
      ]}
    />
  );
}
