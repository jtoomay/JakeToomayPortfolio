import { FaqItem } from "@/components/marketing/faq-item";
import { JsonLd } from "@/components/marketing/json-ld";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section";
import { faq, site } from "@/lib/site";

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: { "@type": "Answer", text: item.answer },
  })),
};

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="py-20 sm:py-24 lg:py-32">
      <JsonLd data={faqSchema} />
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="faq-title"
            label="// 05 FAQ"
            title="Questions, answered."
            intro={
              <>
                Don&apos;t see yours? Email{" "}
                <a
                  href={`mailto:${site.email}`}
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  {site.email}
                </a>{" "}
                and I&apos;ll answer it directly.
              </>
            }
          />
        </div>
        <Reveal>
          <div className="border-t border-border">
            {faq.map((item) => (
              <FaqItem key={item.question} question={item.question} answer={item.answer} />
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
