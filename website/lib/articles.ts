import { parseArticleBody } from "./articleBody.mjs";
import { ArticleData, ArticleHeading, ArticleItem } from "@/types";
import fs from "fs";
import matter from "gray-matter";
import path from "path";
import { remark } from "remark";
import html from "remark-html";

const articlesDirectory = path.join(process.cwd(), "articles");

export function articleExists(id: string): boolean {
    const isValidArticleSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);

    if (!isValidArticleSlug) {
        return false;
    }

    return fs.existsSync(path.join(articlesDirectory, `${id}.md`));
}

function cleanMarkdownExcerpt(value: string): string {
    return value
        .replace(/^>\s?/gm, "")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[*_`~]/g, "")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

function createArticleExcerpt(content: string): string {
    const lines = content.split("\n");
    const quotedLines: string[] = [];
    let collectingQuote = false;

    for (const line of lines) {
        const trimmedLine = line.trim();

        if (trimmedLine.startsWith(">")) {
            collectingQuote = true;
            quotedLines.push(trimmedLine);
            continue;
        }

        if (collectingQuote) break;
    }

    const fallbackParagraph = lines.find((line) => {
        const trimmedLine = line.trim();
        return trimmedLine && !trimmedLine.startsWith("#") && !trimmedLine.startsWith("![");
    }) ?? "";

    const excerpt = cleanMarkdownExcerpt(quotedLines.join(" ") || fallbackParagraph);

    if (excerpt.length <= 175) return excerpt;

    const shortenedExcerpt = excerpt.slice(0, 175).replace(/\s+\S*$/, "");
    return `${shortenedExcerpt}…`;
}

function estimateReadingMinutes(markdownContent: string): number {
    const plain = cleanMarkdownExcerpt(markdownContent);
    const words = plain ? plain.split(" ").length : 0;
    return Math.max(1, Math.round(words / 200));
}

function decodeHtmlEntities(value: string): string {
    return value
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&#x27;/g, "'");
}

function slugifyHeading(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-") || "section";
}

function addHeadingAnchors(rawHtml: string): { html: string; headings: ArticleHeading[] } {
    const headings: ArticleHeading[] = [];
    const seen = new Map<string, number>();

    const htmlWithIds = rawHtml.replace(
        /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
        (match, levelStr: string, attrs: string, inner: string) => {
            const plainText = decodeHtmlEntities(inner.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
            if (!plainText) return match;

            const baseSlug = slugifyHeading(plainText);
            const count = seen.get(baseSlug) ?? 0;
            seen.set(baseSlug, count + 1);
            const id = count === 0 ? baseSlug : `${baseSlug}-${count + 1}`;
            const level = Number(levelStr) === 3 ? 3 : 2;

            headings.push({ id, text: plainText, level });

            if (/\bid\s*=/.test(attrs)) {
                return `<h${level}${attrs}>${inner}</h${level}>`;
            }
            return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
        },
    );

    return { html: htmlWithIds, headings };
}

function parseArticleDate(date: string): number {
    const [day, month, year] = date.split("-").map(Number);

    if (!day || !month || !year) {
        return 0;
    }

    return new Date(year, month - 1, day).getTime();
}

function getSortedArticles(): ArticleItem[] {
    const fileNames = fs.readdirSync(articlesDirectory);

    const allArticlesData = fileNames.map((fileName) => {
        const id = fileName.replace(/\.md$/, "");
        const fullPath = path.join(articlesDirectory, fileName);
        const fileContents = fs.readFileSync(fullPath, "utf8");
        const matterResult = matter(fileContents);

        return {
            id,
            ...matterResult.data,
            excerpt: matterResult.data.excerpt ?? createArticleExcerpt(matterResult.content),
            readingMinutes: estimateReadingMinutes(matterResult.content),
        } as ArticleItem;
    });

    return allArticlesData.sort((a, b) => {
        const timeA = parseArticleDate(a.date);
        const timeB = parseArticleDate(b.date);

        return timeB - timeA;
    });
}

export function getArticleIds(): ArticleItem["id"][] {
    return fs
        .readdirSync(articlesDirectory)
        .filter((fileName) => fileName.endsWith(".md"))
        .map((fileName) => fileName.replace(/\.md$/, ""));
}

export function getCatogorisedArticles(category?: string): Record<string, ArticleItem[]> {
    const sortedArticles = getSortedArticles();
    const categorisedArticles: Record<string, ArticleItem[]> = {};

    sortedArticles.forEach((article) => {
        if(category && article.category !== category)
            return;

        if (!categorisedArticles[article.category]) {
            categorisedArticles[article.category] = [];
        }

        categorisedArticles[article.category].push(article);
    });
    
    return categorisedArticles;
}

export function getShowcaseArticles(): ArticleItem[] {
    const articles = getSortedArticles();
    const articlesById = new Map(articles.map((article) => [article.id, article]));
    const latestPlatformUpdate = articles.find(
        (article) => article.category === "Platform Updates",
    );

    const selectedArticles = [
        articlesById.get("optiflowz-is-now-an-official-hostinger-partner"),
        latestPlatformUpdate,
        articlesById.get("healthplus-website-by-optiflowz"),
    ];

    return selectedArticles.filter(
        (article): article is ArticleItem => article !== undefined,
    );
}

export function getRelatedArticles(
    currentId: ArticleItem["id"],
    category: string,
    limit = 3,
): ArticleItem[] {
    const articles = getSortedArticles().filter((article) => article.id !== currentId);
    const sameCategory = articles.filter((article) => article.category === category);
    const otherCategories = articles.filter((article) => article.category !== category);

    return [...sameCategory, ...otherCategories].slice(0, limit);
}

export async function getArticleData(id: ArticleItem["id"]): Promise<ArticleData> {
    const fullPath = path.join(articlesDirectory, `${id}.md`);
    const fileContents = fs.readFileSync(fullPath, "utf8");
    const matterResult = matter(fileContents);
    const articleMetadata = matterResult.data as Omit<ArticleItem, "id">;
    const markdown = remark().use(html);
    const { document, displayDate, cover } = parseArticleBody(matterResult.content, articleMetadata);

    const { html: contentHtml, headings } = addHeadingAnchors(markdown.stringify(document));

    return {
        id,
        ...articleMetadata,
        excerpt: articleMetadata.excerpt ?? createArticleExcerpt(matterResult.content),
        readingMinutes: estimateReadingMinutes(matterResult.content),
        displayDate,
        cover,
        contentHtml,
        headings,
    };
}
