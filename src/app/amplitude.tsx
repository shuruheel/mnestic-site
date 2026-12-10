"use client";

import { useEffect } from "react";
import * as amplitude from "@amplitude/unified";

let initialized = false;

export function Amplitude() {
  useEffect(() => {
    if (initialized) return;
    const apiKey = process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY?.trim();
    if (!apiKey) return;
    initialized = true;
    amplitude.initAll(apiKey, {
      serverZone: "US",
      analytics: {
        autocapture: true,
      },
      sessionReplay: {
        sampleRate: 1,
      },
    });
  }, []);

  return null;
}
