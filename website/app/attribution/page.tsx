import FadeInOnScroll from "@/app/components/fadeInOnScroll";
import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata, createBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Attribution",
  description:
    "Third-party assets, 3D models, and open-source licenses attributed and used across the OptiFlowz website and products.",
  path: "/attribution",
});

export default function Attribution() {
  const breadcrumbJsonLd = createBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Attribution", path: "/attribution" },
  ]);

  return (
    <main id="main-content" className="pp-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <FadeInOnScroll>
        <div className="pp-header">
          <h1 className="mainTitlePP">Attribution</h1>
          <p className="text-[1rem]">
            Credits and licenses for third-party creative assets used across our website.
          </p>
        </div>
      </FadeInOnScroll>

      <FadeInOnScroll delay={100}>
        <section>
          <h2 className="smallTitle">14-inch MacBook Pro 3D Model</h2>
          <p>
            <a
              href="https://sketchfab.com/3d-models/macbook-pro-14-space-gray-95b968f6e3054642be42093ea56f90b8"
              target="_blank"
              rel="noopener noreferrer"
            >
              Macbook Pro 14 Space Gray
            </a>
            {" by "}
            <a
              href="https://sketchfab.com/appleyss"
              target="_blank"
              rel="noopener noreferrer"
            >
              appleyss
            </a>
            {", licensed under "}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer"
            >
              CC BY 4.0
            </a>
            .
          </p>
          <p>
            Adapted with a scroll-controlled view, optimized geometry, adjusted Space Black materials and studio lighting, and OptiFlowz platform video rendered on the display.
          </p>
        </section>
      </FadeInOnScroll>

      <FadeInOnScroll delay={200}>
        <section>
          <h2 className="smallTitle">Typography &amp; Open-Source Fonts</h2>
          <p>
            This website self-hosts open-source typefaces licensed under the{" "}
            <a
              href="https://openfontlicense.org/"
              target="_blank"
              rel="noopener noreferrer"
            >
              SIL Open Font License 1.1
            </a>
            , including <strong>Gabarito</strong>, <strong>Solitreo</strong>, and <strong>Allura</strong>.
          </p>
        </section>
      </FadeInOnScroll>

      <FadeInOnScroll delay={300}>
        <section className="contactSection">
          <h2 className="smallTitle">Questions About Licenses?</h2>
          <p>
            If you believe any attribution is missing or needs clarification, please reach out to us via our{" "}
            <Link href="/contact">Contact page</Link> or by email at{" "}
            <a href="mailto:office@optiflowz.com">office@optiflowz.com</a>.
          </p>
        </section>
      </FadeInOnScroll>
    </main>
  );
}
