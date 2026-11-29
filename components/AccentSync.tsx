"use client";

import { useEffect } from "react";
import { getSettings } from "@/lib/queries";
import { applyAccent } from "@/lib/tampilan";

export default function AccentSync() {
  useEffect(() => {
    getSettings()
      .then((settings) => {
        applyAccent(settings.ThemeColor || "hijau");
      })
      .catch((err) => {
        console.error(err);
      });
  }, []);

  return null;
}
