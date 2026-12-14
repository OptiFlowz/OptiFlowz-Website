import {
  articleExists,
  getArticleData,
  getArticleIds,
  getRelatedArticles,
} from "@/lib/articles";
import { ArticleData, ArticleItem } from "@/types";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ArticleListener from "./articleListener";
import ArticleReadingProgress from "./articleReadingProgress";
import ArticleShareBar from "./articleShareBar";
import "../styles/blog.css";
import articleAudio from "@/lib/articleAudio.json";
import { notFound } from "next/navigation";
import FadeInOnScroll from "../components/fadeInOnScroll";
import BlogArticleCard from "../blog/blogArticleCard";
import { ArrowSVG } from "../constants";
import {
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  createBreadcrumbJsonLd,
  serializeJsonLd,
} from "@/lib/seo";

const recordings: Record<string, { src: string; duration: number }> = articleAudio;

type Props = {
  params: Promise<{ articleSlug: ArticleItem["id"] }>;
};

function getPublishedTime(date: string): string | undefined {
  const [day, month, year] = date.split("-").map(Number);

  if (!day || !month || !year) return undefined;

  return new Date(Date.UTC(year, month - 1, day)).toISOString();
}

function getArticleDescription(article: ArticleData): string {
  return (
    article.seoDescription ??
    article.excerpt ??
    `Read ${article.title}, an OptiFlowz article about ${article.category}.`
  );
}

function countWords(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.split(" ").length : 0;
}

export function generateStaticParams() {
  return getArticleIds().map((articleSlug) => ({ articleSlug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const articleSlug = (await params).articleSlug;

  if (!articleExists(articleSlug)) {
    return {
      title: "Article not found",
      robots: { index: false, follow: false },
    };
  }

  const article = await getArticleData(articleSlug);
  const title = article.seoTitle ?? article.title;
  const description = getArticleDescription(article);
  const canonicalPath = `/${article.id}`;
  const publishedTime = getPublishedTime(article.date);
  const socialImage = {
    url: article.bannerPoster ?? article.banner,
    alt: article.title,
  };

  return {
    title,
    description,
    authors: [{ name: SITE_NAME, url: "/about-us" }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: article.category,
    keywords: [article.category, SITE_NAME, "digital platforms", "business technology"],
    alternates: {
      canonical: canonicalPath,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonicalPath,
      siteName: SITE_NAME,
      locale: "en_US",
      publishedTime,
      authors: [SITE_NAME],
      section: article.category,
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage],
    },
  };
}

export default async function Article({ params }: Props) {
  const articleSlug = (await params).articleSlug;

  if (!articleExists(articleSlug)) {
    notFound();
  }

  const articleData = await getArticleData(articleSlug);
  const description = getArticleDescription(articleData);
  const publishedTime = getPublishedTime(articleData.date);
  const recording = recordings[articleSlug];
  const articleUrl = absoluteUrl(`/${articleData.id}`);
  const wordCount = countWords(articleData.contentHtml);
  const relatedArticles = getRelatedArticles(articleData.id, articleData.category, 3);
  const isAnimatedCover =
    articleData.cover.src.endsWith(".gif") ||
    articleData.cover.src.endsWith("-animated.webp");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: articleData.title,
    description,
    image: absoluteUrl(articleData.bannerPoster ?? articleData.banner),
    datePublished: publishedTime,
    dateModified: publishedTime,
    articleSection: articleData.category,
    inLanguage: "en-US",
    wordCount,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    author: {
      "@id": `${SITE_URL}/#organization`,
    },
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
  };

  const breadcrumbJsonLd = createBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
    { name: articleData.title, path: `/${articleData.id}` },
  ]);

  const categoryHref = `/blog?category=${encodeURIComponent(articleData.category)}#blog-categories`;

  return (
    <main id="main-content" className="article-main">
      <ArticleReadingProgress key={articleSlug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbJsonLd),
        }}
      />
      <FadeInOnScroll threshold={0} className="article-layout-wrap">
        <div className="article-layout">
          <article className="w-full">
            <h1>{articleData.title}</h1>
            <div className="article-meta-row">
              <div className="article-meta">
                <Link href={categoryHref} className="article-category">
                  Category: {articleData.category}
                </Link>
                <div className="article-meta-details">
                  <time dateTime={publishedTime}>{articleData.displayDate}</time>
                  <span className="article-meta-dot" aria-hidden="true">·</span>
                  <span>{articleData.readingMinutes} min read</span>
                </div>
              </div>
              <ArticleShareBar
                title={articleData.title}
                url={articleUrl}
                slug={articleData.id}
              />
            </div>
            {articleData.youtubeVideoId ? (
              <iframe
                className="article-cover"
                src={`https://www.youtube-nocookie.com/embed/${articleData.youtubeVideoId}`}
                title={articleData.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <Image
                className="article-cover"
                src={articleData.cover.src}
                alt={articleData.cover.alt || articleData.title}
                width={1200}
                height={675}
                sizes="(max-width: 820px) calc(100vw - 40px), 800px"
                unoptimized={isAnimatedCover}
                priority
                fetchPriority="high"
              />
            )}
            {recording && (
              <ArticleListener
                key={recording.src}
                {...recording}
                title={articleData.title}
                category={articleData.category}
                artwork={articleData.bannerPoster ?? articleData.banner}
              />
            )}
            <div
              id="article-body"
              className="article-body"
              dangerouslySetInnerHTML={{ __html: articleData.contentHtml }}
            />
          </article>
        </div>
      </FadeInOnScroll>

      {relatedArticles.length > 0 ? (
        <section className="article-related-section" aria-labelledby="related-articles-heading">
          <div className="about-section-heading">
            <h2 id="related-articles-heading" className="about-eyebrow">
              Keep reading
            </h2>
            <Link className="about-text-link blog-highlights-link noLineHover" href="/blog">
              View all articles {ArrowSVG}
            </Link>
          </div>
          <div className="about-journal-grid">
            {relatedArticles.map((related) => (
              <BlogArticleCard key={related.id} article={related} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
