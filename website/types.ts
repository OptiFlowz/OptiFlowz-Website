export type ArticleHeading = {
    id: string,
    text: string,
    level: 2 | 3
}

export type ArticleItem = {
    id: string,
    title: string,
    date: string,
    category: string,
    banner: string,
    bannerPoster?: string,
    youtubeVideoId?: string,
    excerpt?: string,
    seoTitle?: string,
    seoDescription?: string,
    readingMinutes: number
}

export type ArticleData = ArticleItem & {
    displayDate: string,
    cover: { src: string, alt: string },
    contentHtml: string,
    headings: ArticleHeading[]
}
