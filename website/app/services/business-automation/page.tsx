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
  "Eliminate repetitive manual work with OptiFlowz business automation—custom workflows, system integrations, and bespoke AI assistants built for your operations.";

export const metadata: Metadata = buildPageMetadata({
  title: "Business Automation",
  description: pageDescription,
  path: "/services/business-automation",
  image: {
    url: "/services/BuAutomationBanner-v2.webp",
    width: 1280,
    height: 720,
    alt: "OptiFlowz business workflow automation and AI assistants",
  },
  keywords: [
    "business automation",
    "workflow automation",
    "AI assistants for business",
    "custom system integrations",
    "OptiFlowz",
  ],
});

export default function BusinessAutomation() {
  const serviceJsonLd = createServiceJsonLd({
    name: "Business Automation",
    serviceType: "Workflow Automation, Integrations & AI Assistants",
    description: pageDescription,
    path: "/services/business-automation",
    image: "/services/BuAutomationBanner-v2.webp",
  });
  const breadcrumbJsonLd = createBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Services", path: "/#services" },
    { name: "Business Automation", path: "/services/business-automation" },
  ]);

  const sections: TimelineSectionItem[] = [
    {
      label: "Your Business on Autopilot",
      image: { src: "/business-automation/BusinessAutopilotBanner.webp", alt: "Intelligent workflow automation by OptiFlowz" },
      title: "Intelligent Workflow Automation",
      description: [
        "Stop wasting time on repetitive tasks. Our automation engine handles the heavy lifting—from lead management to content distribution—allowing you to focus on high-level strategy while your digital ecosystem runs flawlessly in the background.",
      ],
    },
    {
      label: "AI Powered Chatbots",
      image: { src: "/business-automation/AIPoweredChatbotsBanner.webp", alt: "Custom-trained AI assistants and chatbots" },
      title: "Bespoke AI Assistants",
      description: [
        "Give your brand a digital voice that learns. We build custom-trained AI models that understand your specific business logic, services, and tone.",
        "Whether it's integrated into your video platform or web app, our chatbots provide a seamless, high-tech experience that feels personal and professional.",
      ],
    },
    {
      label: "Streamlined Business Logic",
      image: { src: "/business-automation/AutomateEveryWorkflowBanner.webp", alt: "Custom automation bridges connecting business apps" },
      title: "Automate Every Workflow",
      description: [
        "Transform your daily operations into a seamless, self-sustaining ecosystem.",
        "We build custom automation bridges between your apps and data, ensuring that every lead is tracked, every update is synced, and every workflow is optimized for maximum output with zero manual effort.",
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
          <h1 className="mainTitlePP">Business Automation</h1>
          <p>Streamline your workflows and eliminate repetitive tasks with our custom automation solutions.</p>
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
          <h2 className="smallTitle">Business Automation Pricing</h2>
          <p>Pricing for our business automation services isn&apos;t currently available. Contact us to get a custom quote.</p>
          <div className="flex gap-4">
            <TrackedLink
              className="button noLineHover"
              href="/contact"
              eventName="contact_cta_click"
              eventProps={{ source: "business_automation_pricing" }}
            >
              Contact Us{ArrowSVG}
            </TrackedLink>
          </div>
        </section>
      </FadeInOnScroll>
    </main>
  );
}
