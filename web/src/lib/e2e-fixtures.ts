import { placeholderSettings } from "./placeholder";
import type { SiteSettings } from "./sanity";

// Feste Testdaten für `npm run test:e2e` – unabhängig davon, was im Studio steht
const testImage = { _type: "image", asset: { _type: "reference", _ref: "image-abc123-800x600-jpg" } } as const;

export const e2eSettings: SiteSettings = {
  ...placeholderSettings,
  ownerName: "Test Therapeutin",
  address: "Praxis: Teststrasse 1\nPostadresse: Postweg 2\n5607 Uezwil",
  phone: "079 000 00 00",
  heroImage: { ...testImage, alt: "Hund bei der Massage" },
  aboutImage: { ...testImage, alt: "Melinda mit Hund" },
  aboutTeaser: "Kurz über mich für die Startseite.",
  methods: [
    { _key: "a", name: "Testmassage", text: "Lockert die Muskeln.", image: { ...testImage, alt: "Massage" }, image2: { ...testImage, alt: "Massage am Rücken" } },
    { _key: "b", name: "Testtraining", text: "Mehr Kraft und Koordination." },
  ],
  requestTypes: ["Erster Termin", "Folgetermin", "Allgemeine Frage"],
  prices: [
    { _key: "p1", name: "Testbehandlung", duration: "ca. 90 Minuten", price: "CHF 80.–", text: "Kennenlernen und erste Behandlung." },
    { _key: "p2", name: "Folgetest", duration: "45 Minuten", price: "CHF 50.–" },
  ],
  paymentText: "bar oder mit TWINT",
  noticeTitle: "Testhinweis",
  noticeText: "Preise während der Ausbildung.",
};
