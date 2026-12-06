import type { Metadata } from "next";
import TrackedLink from "@/app/components/trackedLink";
import ReusableTimelineSection, { TimelineSectionItem } from "@/app/components/reusableTimeLineSection";
import { ArrowSVG } from "../../constants";
import FadeInOnScroll from "@/app/components/fadeInOnScroll";
import {
  buildPageMetadata,
  createBreadcrumbJsonLd,
  createServiceJsonLd,
  serializeJsonLd,
} from "@/lib/seo";

const pageDescription =
  "Modern web design, custom web application development, technical SEO, and reliable hosting support from OptiFlowz, an official Hostinger Partner.";

export const metadata: Metadata = buildPageMetadata({
  title: "Web Design and Development",
  description: pageDescription,
  path: "/services/web-design-and-development",
  image: {
    url: "/services/WebDesignBanner-v2.webp",
    width: 1280,
    height: 720,
    alt: "OptiFlowz web design and development services",
  },
  keywords: [
    "web design and development",
    "custom web applications",
    "technical SEO",
    "Hostinger Partner",
    "OptiFlowz",
  ],
});

export default function WebDesignAndDevelopment() {
  const serviceJsonLd = createServiceJsonLd({
    name: "Web Design and Development",
    serviceType: "Web Design, Custom Web Applications & Technical SEO",
    description: pageDescription,
    path: "/services/web-design-and-development",
    image: "/services/WebDesignBanner-v2.webp",
  });
  const breadcrumbJsonLd = createBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Services", path: "/#services" },
    { name: "Web Design and Development", path: "/services/web-design-and-development" },
  ]);

  const sections: TimelineSectionItem[] = [
    {
      label: "Convert Searches into Sales",
      image: { src: "/web-design/SEOBanner.webp", alt: "OptiFlowz data-driven SEO framework" },
      title: "Data-Driven SEO",
      description: [
        "Stop guessing and start growing. Our SEO framework combines technical precision with strategic keyword targeting, turning your website into a powerful lead-generation machine that works around the clock.",
      ],
    },
    {
      label: "Seamless on every screen",
      image: { src: "/web-design/WebsitesThatWorkBanner.webp", alt: "Responsive web design across desktop and mobile devices" },
      title: "Fully Responsive Design",
      description: [
        "Your website should look stunning whether it's on a 27-inch monitor or a smartphone.",
        "We build fluid, adaptive interfaces that automatically adjust to any screen size, providing a consistent and professional experience for every visitor.",
      ],
    },
    {
      label: "Built to scale with your ambition",
      image: { src: "/web-design/BuiltToScaleBanner.webp", alt: "Scalable web infrastructure architecture" },
      title: "Scalable Web Infrastructure",
      description: [
        "As your business grows, your technology should too. We build powerful web applications designed to handle increasing traffic and complex data, ensuring your platform remains fast and reliable no matter how large your audience becomes.",
      ],
    },
    {
      label: "Launch on a stronger foundation",
      image: {
        src: "/web-design/HostingerPartnerBanner.webp",
        alt: "OptiFlowz official Hostinger Partner hosting infrastructure",
      },
      title: "Official Hostinger Partner",
      description: [
        "Our Hostinger partnership adds a stronger operational layer to web projects that need hosting, migration, domain setup, or ongoing management.",
        "You get one team from design and development through launch, with infrastructure decisions made early and access to partner-level technical support when a project needs it.",
      ],
    },
  ];

  return (
    <main id="main-content" className="pp-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <FadeInOnScroll>
        <div className="pp-header">
          <h1 className="mainTitlePP">Web design &amp; development</h1>
          <p>Modern, responsive websites built with cutting-edge technology.</p>
        </div>
      </FadeInOnScroll>
      <FadeInOnScroll delay={100} threshold={0.01}>
        <ReusableTimelineSection
          sections={sections}
          dotIcon={ArrowSVG}
        />
      </FadeInOnScroll>
      <FadeInOnScroll delay={300}>
        <section>
          <h2 className="smallTitle">Web design and development pricing</h2>
          <p>Pricing for our web design and development isn&apos;t currently available. Contact us to get a custom quote.</p>
          <div className="flex gap-4">
            <TrackedLink
              className="button noLineHover"
              href="/contact"
              eventName="contact_cta_click"
              eventProps={{ source: "web_design_pricing" }}
            >
              Contact Us{ArrowSVG}
            </TrackedLink>
          </div>
        </section>
      </FadeInOnScroll>
    </main>
  );
}
