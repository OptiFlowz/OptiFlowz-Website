"use client";

import { track } from "@vercel/analytics";

export type ConversionEventName =
  | "try_platform_click"
  | "book_call_click"
  | "contact_cta_click"
  | "contact_form_submit"
  | "article_share";

export type ConversionEventProps = Record<string, string | number | boolean>;

export function trackConversion(
  name: ConversionEventName,
  properties?: ConversionEventProps
) {
  try {
    track(name, properties);
  } catch {
    // Analytics must never interrupt navigation or user actions.
  }
}
