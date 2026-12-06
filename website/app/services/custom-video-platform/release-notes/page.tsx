import type { Metadata } from "next";
import "../../../styles/release-notes.css";
import FadeInOnScroll from "@/app/components/fadeInOnScroll";
import ReleaseNotesTimeline from "./releaseNotesTimeline";
import {
  buildPageMetadata,
  createBreadcrumbJsonLd,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Video Platform Release Notes",
  description:
    "Follow every new feature, UI improvement, fix, and platform release for the OptiFlowz Video Platform in one chronological timeline.",
  path: "/services/custom-video-platform/release-notes",
  image: {
    url: "/video-platform/optiflowz-video-platform-hero.webp",
    alt: "OptiFlowz Video Platform release notes",
  },
  keywords: [
    "OptiFlowz Video Platform release notes",
    "video platform changelog",
    "OptiFlowz updates",
  ],
});

export default function ReleaseNotes() {
  const breadcrumbJsonLd = createBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "OptiFlowz Video Platform", path: "/services/custom-video-platform" },
    { name: "Release Notes", path: "/services/custom-video-platform/release-notes" },
  ]);

  return (
    <main id="main-content" className="pp-main release-notes-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <FadeInOnScroll>
        <div className="release-notes-intro">
          <h1 className="mainTitlePP">OptiFlowz Video Platform release notes</h1>
          <p>
            Follow every new feature, interface improvement, fix, and platform update
            in one clear timeline.
          </p>
        </div>
      </FadeInOnScroll>

      <ReleaseNotesTimeline />
    </main>
  );
}
