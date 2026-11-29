"use client";

import { useEffect } from "react";

// Öffnet den Akkordeon-Eintrag, auf den die Adresse zeigt (z. B. /angebot#lasertherapie von der Startseite)
export function OpenFromHash() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const details = id ? document.getElementById(id)?.querySelector("details") : null;
      if (details) {
        details.open = true;
        details.scrollIntoView({ block: "start" });
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
