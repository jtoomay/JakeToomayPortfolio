import { Suspense } from "react";
import { ContactSection } from "@/components/marketing/contact-section";
import { Faq } from "@/components/marketing/faq";
import { Hero } from "@/components/marketing/hero";
import { JsonLd } from "@/components/marketing/json-ld";
import { Pricing } from "@/components/marketing/pricing";
import { Process } from "@/components/marketing/process";
import { SelectedWork } from "@/components/marketing/selected-work";
import { Services } from "@/components/marketing/services";
import { Testimonials } from "@/components/marketing/testimonials";
import { TrustStrip } from "@/components/marketing/trust-strip";
import { WhyOneDeveloper } from "@/components/marketing/why-one-developer";
import { site } from "@/lib/site";

const organization = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: site.name,
  legalName: site.legalName,
  url: site.url,
  email: site.email,
  description: site.description,
  priceRange: site.priceRange,
  founder: { "@type": "Person", name: site.owner },
  address: {
    "@type": "PostalAddress",
    addressLocality: site.city,
    addressRegion: site.region,
    addressCountry: "US",
  },
  areaServed: site.area,
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={organization} />
      <Hero />
      <TrustStrip />
      {/* Database-backed sections hide themselves when empty. */}
      <Suspense fallback={null}>
        <SelectedWork />
      </Suspense>
      <Services />
      <Pricing />
      <Process />
      <WhyOneDeveloper />
      <Suspense fallback={null}>
        <Testimonials />
      </Suspense>
      <Faq />
      <ContactSection />
    </>
  );
}
