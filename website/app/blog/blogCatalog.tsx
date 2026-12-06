"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ArticleItem } from "@/types";
import FadeInOnScroll from "@/app/components/fadeInOnScroll";
import BlogCategoryFilters from "./blogCategoryFilters";
import BlogArticleGrid from "./blogArticleGrid";

type BlogCatalogProps = {
  categories: string[];
  articles: ArticleItem[];
  featuredArticleId?: string;
};

function readCategoryFromLocation(validCategories: string[]): string | undefined {
  if (typeof window === "undefined") return undefined;
  const raw = new URLSearchParams(window.location.search).get("category");
  if (!raw) return undefined;
  return validCategories.includes(raw) ? raw : raw;
}

export default function BlogCatalog({
  categories,
  articles,
  featuredArticleId,
}: BlogCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);

  useEffect(() => {
    const syncFromUrl = () => {
      const fromUrl = readCategoryFromLocation(categories);
      setSelectedCategory(fromUrl);
    };

    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [categories]);

  const handleSelectCategory = useCallback((category?: string) => {
    setSelectedCategory(category);
    const nextUrl = category
      ? `/blog?category=${encodeURIComponent(category)}#blog-categories`
      : "/blog#blog-categories";
    window.history.pushState(null, "", nextUrl);
  }, []);

  const remainingArticles = useMemo(
    () =>
      articles.filter((article) => {
        if (article.id === featuredArticleId) return false;
        return !selectedCategory || article.category === selectedCategory;
      }),
    [articles, featuredArticleId, selectedCategory]
  );

  return (
    <>
      <FadeInOnScroll delay={130} threshold={0} distance={18} initialScale={0.99}>
        <BlogCategoryFilters
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
        />
      </FadeInOnScroll>

      {remainingArticles.length > 0 ? (
        <section className="blog-index" id="latest-articles">
          <FadeInOnScroll delay={160} threshold={0} distance={18} initialScale={0.99}>
            <div className="blog-section-heading">
              <h2>
                {selectedCategory
                  ? `Latest articles from ${selectedCategory}`
                  : "Latest articles"}
              </h2>
              <span>
                {remainingArticles.length}{" "}
                {remainingArticles.length === 1 ? "article" : "articles"}
              </span>
            </div>
          </FadeInOnScroll>
          <BlogArticleGrid articles={remainingArticles} />
        </section>
      ) : (
        <section className="blog-empty-state" id="latest-articles">
          <h2>No articles found</h2>
          <p>There are no posts in this category yet.</p>
          <button
            type="button"
            className="button noLineHover"
            onClick={() => handleSelectCategory(undefined)}
          >
            View all articles
          </button>
        </section>
      )}
    </>
  );
}
