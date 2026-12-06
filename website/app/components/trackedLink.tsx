"use client";

import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import {
  trackConversion,
  type ConversionEventName,
  type ConversionEventProps,
} from "@/lib/analytics";

type TrackedLinkProps = LinkProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    eventName: ConversionEventName;
    eventProps?: ConversionEventProps;
    children: ReactNode;
  };

export default function TrackedLink({
  eventName,
  eventProps,
  onClick,
  children,
  ...rest
}: TrackedLinkProps) {
  return (
    <Link
      {...rest}
      onClick={(event) => {
        trackConversion(eventName, eventProps);
        onClick?.(event);
      }}
    >
      {children}
    </Link>
  );
}
