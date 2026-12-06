import FadeInOnScroll from "@/app/components/fadeInOnScroll";
import type { Metadata } from "next";
import { getCatogorisedArticles } from "@/lib/articles";
import BlogFeaturedCardMotion from "./blogFeaturedCardMotion";
import BlogCatalog from "./blogCatalog";
import "../styles/blog.css";
import {
  SITE_URL,
  absoluteUrl,
  buildPageMetadata,
  createBreadcrumbJsonLd,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Blog",
  description:
    "Practical insights on custom video platforms, web engineering, operational clarity, and business automation from the OptiFlowz team.",
  path: "/blog",
  keywords: [
    "OptiFlowz blog",
    "video platform insights",
    "workflow automation articles",
    "web engineering blog",
  ],
});

export default function Blog() {
  const allArticlesByCategory = getCatogorisedArticles();
  const categories = Object.keys(allArticlesByCategory).sort((a, b) => a.localeCompare(b));
  const allArticles = Object.values(allArticlesByCategory)
    .flat()
    .sort((a, b) => {
      const [dayA, monthA, yearA] = a.date.split("-").map(Number);
      const [dayB, monthB, yearB] = b.date.split("-").map(Number);

      return new Date(yearB, monthB - 1, dayB).getTime() - new Date(yearA, monthA - 1, dayA).getTime();
    });
  const featuredArticle = allArticles.find((article) => article.category === "Platform Updates");

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "OptiFlowz Blog",
    url: absoluteUrl("/blog"),
    description:
      "Practical insights on custom video platforms, web engineering, operational clarity, and business automation from the OptiFlowz team.",
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
    blogPost: allArticles.slice(0, 12).map((article) => ({
      "@type": "BlogPosting",
      headline: article.title,
      url: absoluteUrl(`/${article.id}`),
      image: absoluteUrl(article.bannerPoster ?? article.banner),
    })),
  };
  const breadcrumbJsonLd = createBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
  ]);

  return (
    <main id="main-content" className="pp-main blog-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(blogJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <FadeInOnScroll threshold={0} distance={24} initialScale={0.98}>
        <section className="blog-hero">
          <div className="blog-hero-copy">
            <h1 className="mainTitlePP">Blog</h1>
            <p>Read our latest news and updates</p>
          </div>
          <div className="blog-publishing-schedule">
            <strong>New article every Friday</strong>
            <span>09:00 UTC</span>
          </div>
        </section>
      </FadeInOnScroll>

      {featuredArticle ? (
        <FadeInOnScroll delay={80} threshold={0} distance={24} initialScale={0.985}>
          <section className="blog-featured-section">
            <div className="blog-section-heading">
              <h2>Featured</h2>
            </div>
            <BlogFeaturedCardMotion article={featuredArticle} />
          </section>
        </FadeInOnScroll>
      ) : null}

      <BlogCatalog
        categories={categories}
        articles={allArticles}
        featuredArticleId={featuredArticle?.id}
      />
    </main>
  );
}
