"use client";

import type { AnchorHTMLAttributes, ReactNode } from "react";
import { trackEvent, type AnalyticsProperties } from "@/lib/analytics";

interface TrackedLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  eventName: string;
  eventProps?: AnalyticsProperties;
  children: ReactNode;
}

export function TrackedLink({
  eventName,
  eventProps,
  onClick,
  children,
  ...rest
}: TrackedLinkProps) {
  return (
    <a
      {...rest}
      onClick={(e) => {
        trackEvent(eventName, eventProps);
        onClick?.(e);
      }}
    >
      {children}
    </a>
  );
}
