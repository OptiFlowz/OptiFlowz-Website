import type { Metadata } from "next";
import FadeInOnScroll from "@/app/components/fadeInOnScroll";
import ContactForm from "@/app/components/contactForm";
import {
  SITE_EMAIL,
  SITE_URL,
  absoluteUrl,
  buildPageMetadata,
  createBreadcrumbJsonLd,
  serializeJsonLd,
} from "@/lib/seo";

const pageDescription =
  "Start a conversation with OptiFlowz about custom video platforms, modern web development, or business automation. Send us a message for a tailored quote.";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Us",
  description: pageDescription,
  path: "/contact",
  keywords: [
    "contact OptiFlowz",
    "custom video platform inquiry",
    "web development quote",
    "business automation consultation",
  ],
});

export default function ContactPage() {
  const contactPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Contact OptiFlowz",
    url: absoluteUrl("/contact"),
    description: pageDescription,
    mainEntity: {
      "@id": `${SITE_URL}/#organization`,
    },
  };

  const breadcrumbJsonLd = createBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Contact Us", path: "/contact" },
  ]);

  return (
    <main id="main-content" className="pp-main contact-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(contactPageJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <FadeInOnScroll threshold={0} distance={24} initialScale={0.985}>
        <div className="contact-page-intro">
          <h1 className="mainTitlePP">Contact Us</h1>
          <p>
            Tell us about your platform, website, or automation goals. We typically respond within one business day.
          </p>
        </div>
      </FadeInOnScroll>

      <FadeInOnScroll delay={100} threshold={0} distance={24} initialScale={0.985}>
        <ContactForm />
      </FadeInOnScroll>

      <FadeInOnScroll delay={180} threshold={0.05} distance={20} initialScale={0.99}>
        <section className="contact-page-details">
          <h2 className="smallTitle">Direct Contact</h2>
          <p>
            Prefer email? Reach our team directly at{" "}
            <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a> (Mon–Fri, 09:00–17:00).
          </p>
          <p>OptiFlowz LLC – 30 N Gould St Ste R, Sheridan, WY 82801, USA</p>
        </section>
      </FadeInOnScroll>
    </main>
  );
}
