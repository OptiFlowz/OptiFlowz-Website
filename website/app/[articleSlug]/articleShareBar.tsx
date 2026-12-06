"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { trackConversion } from "@/lib/analytics";

type ArticleShareBarProps = {
  title: string;
  url: string;
  slug: string;
};

export default function ArticleShareBar({
  title,
  url,
  slug,
}: ArticleShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const xUrl = `https://x.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;

  async function handleCopyLink() {
    let success = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const input = document.createElement("textarea");
        input.value = url;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
        success = true;
      } catch {
        success = false;
      }
    }

    if (!success) return;

    trackConversion("article_share", { method: "copy_link", slug });
    setCopied(true);
    setToastVisible(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setToastVisible(false);
      setCopied(false);
    }, 2400);
  }

  return (
    <>
      <div className="article-share" role="group" aria-label="Share this article">
        <a
          href={linkedInUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="article-share-btn noLineHover"
          aria-label="Share on LinkedIn"
          title="Share on LinkedIn"
          onClick={() => trackConversion("article_share", { method: "linkedin", slug })}
        >
          <Image
            src="/social/linkedInSVG.svg"
            alt=""
            width={15}
            height={15}
            className="article-share-icon"
          />
        </a>

        <a
          href={xUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="article-share-btn noLineHover"
          aria-label="Share on X"
          title="Share on X"
          onClick={() => trackConversion("article_share", { method: "x", slug })}
        >
          <Image
            src="/social/XSVG.svg"
            alt=""
            width={14}
            height={14}
            className="article-share-icon"
          />
        </a>

        <button
          type="button"
          className={`article-share-btn article-share-copy${copied ? " is-copied" : ""}`}
          onClick={handleCopyLink}
          aria-label={copied ? "Link copied" : "Copy article link"}
          title="Copy link"
        >
          {copied ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 13a5 5 0 0 0 7.54.54l2.5-2.5a5 5 0 0 0-7.07-7.07l-1.5 1.5M14 11a5 5 0 0 0-7.54-.54l-2.5 2.5a5 5 0 0 0 7.07 7.07l1.5-1.5" />
            </svg>
          )}
          <span>{copied ? "Copied" : "Copy link"}</span>
        </button>
      </div>

      {typeof document !== "undefined" &&
        toastVisible &&
        createPortal(
          <div className="article-share-toast" role="status" aria-live="polite">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 13l4 4L19 7" />
            </svg>
            <span>Link copied to clipboard</span>
          </div>,
          document.body
        )}
    </>
  );
}
