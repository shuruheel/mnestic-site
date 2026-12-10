"use client";

import * as amplitude from "@amplitude/unified";

export type AnalyticsProperties = Record<
  string,
  string | number | boolean | null | undefined
>;

export function trackEvent(
  eventName: string,
  properties?: AnalyticsProperties,
): void {
  if (typeof window === "undefined") return;
  if (!process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY?.trim()) return;
  const clean: Record<string, string | number | boolean> = {
    surface: "mnestic_site",
  };
  if (properties) {
    for (const [key, value] of Object.entries(properties)) {
      if (value !== null && value !== undefined) {
        clean[key] = value;
      }
    }
  }
  try {
    amplitude.track(eventName, clean);
  } catch {
    // Analytics must never break user interactions.
  }
}
