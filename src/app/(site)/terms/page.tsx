import { PageHero } from "@/components/ui/section";
import { getSiteSettings } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({ path: "/terms", title: "Terms of Use | OSL Future", description: "Terms for using the OSL Future website: how vehicle prices, specifications and offers are shown, and how enquiries and bookings are handled." });
}

export default async function TermsPage() {
  const site = await getSiteSettings();
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms of use" />
      <section className="container-x max-w-3xl py-14">
        <div className="prose-osl">
          <p>This website is operated by {site.dealerName}, an authorised dealer of TATA Motors passenger vehicles. By using it you agree to these terms.</p>
          <h2>Product information and prices</h2>
          <p>Vehicle specifications, features and prices are based on information published by TATA Motors and may change without notice. Prices are ex-showroom unless stated otherwise. Images and illustrations are indicative. Please confirm all details with our sales team before booking.</p>
          <h2>Offers</h2>
          <p>Offers are subject to their stated validity, eligibility and terms, and to stock availability. Where an offer here differs from the terms provided at the time of purchase, the terms at purchase apply.</p>
          <h2>Enquiries and bookings</h2>
          <p>Submitting a form is a request to be contacted. It does not confirm a booking, test drive, service appointment or price until our team confirms it.</p>
          <h2>Payments</h2>
          <p>We never ask for payments through this website or into personal bank accounts. Make payments only at our dealership or through official channels we confirm in writing.</p>
          <h2>Trademarks</h2>
          <p>TATA, the TATA logo, Tata.ev and model names are trademarks of their respective owners and are used here by an authorised dealer.</p>
        </div>
      </section>
    </>
  );
}
