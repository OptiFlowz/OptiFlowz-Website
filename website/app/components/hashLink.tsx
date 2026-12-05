"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";

type HashLinkProps = ComponentProps<typeof Link>;

export default function HashLink({ href, onClick, ...props }: HashLinkProps) {
  const pathname = usePathname();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;

    const hrefString = typeof href === "string" ? href : "";
    const hashIndex = hrefString.indexOf("#");
    if (hashIndex === -1) return;

    const targetPath = hrefString.slice(0, hashIndex);
    const hashId = hrefString.slice(hashIndex + 1);
    if (!hashId) return;

    const isSamePage = targetPath === "" || targetPath === pathname;
    if (!isSamePage) return;

    const targetElement = document.getElementById(hashId);
    if (!targetElement) return;

    event.preventDefault();
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targetElement.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });

    if (window.location.hash !== `#${hashId}`) {
      window.history.replaceState(null, "", `#${hashId}`);
    }
  };

  return <Link href={href} onClick={handleClick} {...props} />;
}
