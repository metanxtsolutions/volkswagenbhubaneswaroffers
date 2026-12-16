import { PageHero } from "@/components/ui/section";
import { getSiteSettings } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({ path: "/privacy-policy", title: "Privacy Policy | Volkswagen Bhubaneswar", description: "How Volkswagen Bhubaneswar collects, uses and protects the details you share on this website, who we share them with, and how to access or erase your data." });
}

export default async function PrivacyPage() {
  const site = await getSiteSettings();
  const contact = site.salesEmail ? <a href={`mailto:${site.salesEmail}`}>{site.salesEmail}</a> : "our dealership";
  return (
    <>
      <PageHero tone="light" crumbs={[{ name: "Home", href: "/" }, { name: "Privacy policy" }]} eyebrow="Legal" title="Privacy policy" />
      <section className="shell band">
        <div className="prose-vw max-w-3xl">
          <p>This policy explains how {site.dealerName} (&ldquo;we&rdquo;) handles personal data submitted through this website, in line with India&apos;s Digital Personal Data Protection Act, 2023.</p>
          <h2>What we collect</h2>
          <ul>
            <li>Details you enter in our forms: name, mobile number, email, vehicle of interest, preferred location, date and time, vehicle registration number and your message.</li>
            <li>Marketing source information, such as the campaign (UTM) parameters in the link you used to reach us.</li>
            <li>Technical data: browser type, and a one-way hashed form of your IP address used only to prevent spam.</li>
          </ul>
          <h2>Why we use it</h2>
          <p>To respond to your enquiry, arrange test drives and service appointments, share prices and offers you asked about, and measure which of our marketing channels work. We do not sell your personal data.</p>
          <h2>Consent and your choices</h2>
          <p>We contact you only after you tick the consent box on a form. We record when you gave consent and the wording you agreed to. You can withdraw consent, or ask us to access, correct or erase your data, by contacting {contact}.</p>
          <h2>WhatsApp messages</h2>
          <p>When you submit a test drive or service request, we may send a confirmation of that request to your mobile number on WhatsApp, and pass your name, number and request to our sales or service team on WhatsApp so they can call you. These messages are sent through Meta&apos;s WhatsApp Business Platform by our messaging service provider, both of which process them on our behalf. We do not send offers or promotions on WhatsApp unless you have separately asked for them.</p>
          <p>Reply STOP to any of our automatic WhatsApp messages and we will stop sending them; reply START to receive them again. A new enquiry you submit with the consent box ticked may still get its own confirmation.</p>
          <h2>Cookies and analytics</h2>
          <p>Where enabled, we use Google Analytics, Google Tag Manager, Google Ads and Meta Pixel to understand website usage and measure campaigns. These services may set cookies in your browser.</p>
          <h2>Sharing</h2>
          <p>We may share your enquiry with Volkswagen India and with service providers that help us run the website and our customer communication, only for the purposes above.</p>
          <h2>Retention</h2>
          <p>We keep enquiry records for as long as needed to serve you and to meet legal obligations, and then delete or anonymise them.</p>
        </div>
      </section>
    </>
  );
}
