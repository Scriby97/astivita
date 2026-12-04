import { siteUrl } from "./nav";
import type { SiteSettings } from "./sanity";

/** Beschreibung für Google: eigenes Feld im Studio, sonst der Text unter dem Titel, sonst ein Standardtext */
export function siteDescription(settings: SiteSettings) {
  return (
    settings.seoDescription?.trim() ||
    settings.heroText?.trim() ||
    "Hundetherapie in Uezwil AG: Massage, Triggerpunkttherapie, Lymphdrainage, Lasertherapie und Trainingstherapie für mehr Bewegungsfreude und Lebensqualität deines Hundes."
  );
}

/** Behandlungsmethoden für Google – ohne Einträge wie «Kontraindikationen», die im Studio als Hinweis in der Liste stehen */
export function therapyMethods(settings: SiteSettings) {
  return (settings.methods ?? []).filter((m) => !/kontraindikation|hinweis|wichtig/i.test(m.name));
}

/** Beschreibung der Angebotsseite: die ersten Methoden, damit Google sie nicht abschneidet */
export function offerDescription(settings: SiteSettings) {
  const names = therapyMethods(settings).map((m) => m.name);
  if (names.length === 0) return "Hundetherapie in Uezwil AG: Massage und Bewegungstherapie für deinen Hund.";
  const shown = names.slice(0, 5);
  const list = names.length > 5 ? `${shown.join(", ")} und weitere Methoden` : shown.length > 1 ? `${shown.slice(0, -1).join(", ")} und ${shown.at(-1)}` : shown[0];
  return `Hundetherapie in Uezwil AG: ${list}.`;
}

/** Praxis-Adresse aus dem Adressfeld («Praxis: Letten 11 / 5619 Uezwil»); die Postadresse bleibt weg */
export function practiceAddress(address?: string | null) {
  const lines = (address ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^postadresse/i.test(l))
    .map((l) => l.replace(/^praxis:\s*/i, ""));
  const cityLine = lines.find((l) => /^\d{4}\s/.test(l));
  const street = lines.find((l) => l !== cityLine);
  if (!cityLine || !street) return null;
  const [, postalCode, locality] = cityLine.match(/^(\d{4})\s+(.+)$/)!;
  return { street, postalCode, locality };
}

/**
 * Angaben zur Praxis für Google (schema.org/LocalBusiness als JSON-LD), unsichtbar im Quelltext der Startseite.
 * Damit erkennt Google Name, Adresse, Telefon und Angebot eindeutig – hilfreich bei lokalen Suchen.
 * Alles kommt aus dem Studio und gilt beim nächsten Build.
 */
export function businessJsonLd(settings: SiteSettings) {
  const name = `${settings.siteName ?? "Astivita"} Hundetherapie`;
  const address = practiceAddress(settings.address);
  const socials = [settings.instagram, settings.facebook].filter(Boolean) as string[];
  const methods = therapyMethods(settings);
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteUrl}/#praxis`,
    name,
    description: siteDescription(settings),
    url: siteUrl,
    logo: `${siteUrl}/logo.svg`,
    image: `${siteUrl}/og.png`,
    ...(settings.phone && { telephone: settings.phone }),
    ...(settings.email && { email: settings.email }),
    ...(address && {
      address: {
        "@type": "PostalAddress",
        streetAddress: address.street,
        postalCode: address.postalCode,
        addressLocality: address.locality,
        addressRegion: "AG",
        addressCountry: "CH",
      },
    }),
    areaServed: ["Uezwil", "Freiamt", "Kanton Aargau"],
    ...(settings.ownerName && { founder: { "@type": "Person", name: settings.ownerName } }),
    ...(socials.length > 0 && { sameAs: socials }),
    ...(methods.length > 0 && {
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Behandlungsmethoden",
        itemListElement: methods.map((m) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: m.name, ...(m.text && { description: m.text.slice(0, 300) }) },
        })),
      },
    }),
  };
}

/** JSON sicher in ein <script>-Tag schreiben (kein «</script>» aus Texten im Studio) */
export function jsonLdScript(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
