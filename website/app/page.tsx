import type { Metadata } from "next";
import ProjectsSection from "@/app/components/projectsSection";
import ServicesHomeVer2 from "./components/servicesHomeVer2";
import HeroSection from "@/app/components/heroSection";
import ScrollScaleSections from "@/app/components/scrollScaleSections";
import BlogHighlights from "@/app/components/blogHighlights";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "OptiFlowz - Custom Video Platforms, Web Apps & Automation",
  absoluteTitle: true,
  description:
    "OptiFlowz builds custom video platforms, scalable web applications, and business automation systems for growing organizations.",
  path: "/",
  keywords: [
    "custom video platform",
    "web design and development",
    "business automation",
    "digital platforms",
    "OptiFlowz",
  ],
});

export default function Home() {
  return (
    <main id="main-content" className="home-main">
      <ScrollScaleSections />
      <HeroSection />
      <ServicesHomeVer2 />
      <ProjectsSection />
      <BlogHighlights className="home-blog-highlights" />
    </main>
  );
}
