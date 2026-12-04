"use client";

import { useEffect } from "react";

// Öffnet den Akkordeon-Eintrag, auf den die Adresse zeigt (z. B. /angebot#lasertherapie von der Startseite)
export function OpenFromHash() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const item = id ? document.getElementById(id) : null;
      const details = item?.querySelector("details");
      if (item && details) {
        details.open = true;
        // Den Listeneintrag ansteuern: sein Abstand (scroll-mt) hält den Titel unter der fixen Kopfzeile sichtbar
        item.scrollIntoView({ block: "start" });
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
