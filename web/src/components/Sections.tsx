import Link from "next/link";
import { requestHref } from "@/lib/nav";
import { filled, type Method, type SiteSettings } from "@/lib/sanity";
import { Photo } from "./Photo";

export function Check() {
  return (
    <svg viewBox="0 0 20 20" className="tick mt-1 size-5 shrink-0 text-sage" aria-hidden>
      <circle cx="10" cy="10" r="9" fill="currentColor" opacity={0.15} />
      <path pathLength={1} d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** «Wann ist Hundetherapie sinnvoll?» – Liste mit Häkchen auf Salbeigrün */
export function Indications({ settings, headingLevel = 2 }: { settings: SiteSettings; headingLevel?: 2 | 3 }) {
  if (!filled(settings.indications)) return null;
  const Heading = `h${headingLevel}` as const;
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="rounded-[2rem] bg-sage-light px-6 py-12 sm:px-12 sm:py-16">
        <Heading className="reveal font-display text-4xl font-semibold text-navy sm:text-5xl">{settings.indicationsTitle}</Heading>
        {settings.indicationsIntro && <p className="reveal mt-4 text-lg text-muted">{settings.indicationsIntro}</p>}
        {/* Spalten statt Raster: ein zweizeiliger Punkt rechts schiebt den nächsten links nicht nach unten */}
        <ul className="mt-8 gap-x-10 md:columns-2">
          {settings.indications.map((item) => (
            <li key={item} className="tick-item mb-4 flex break-inside-avoid gap-3 text-lg">
              <Check />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Behandlungsmethoden als kompakte Karten (Startseite): Text auf drei Zeilen gekürzt, Klick öffnet die Methode
 * im Akkordeon auf der Seite «Angebot» */
export function Methods({ methods }: { methods: Method[] }) {
  return (
    <ul className="reveal-row grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {methods.map((m) => (
        <li key={m._key} className="reveal">
          <Link
            href={`/angebot#${methodAnchor(m.name)}`}
            className="method-card flex h-full flex-col gap-2 rounded-3xl border border-line bg-white p-6"
          >
            <h3 className="font-display text-2xl font-semibold text-navy">{m.name}</h3>
            {m.text && <p className="line-clamp-3 text-muted">{m.text}</p>}
            <span className="mt-auto pt-2 text-sm font-semibold text-navy">Mehr erfahren →</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Methoden als Akkordeon (Seite «Angebot»): Name sichtbar, Text und Bild klappen auf. Ohne JavaScript (<details>),
 * per Tastatur bedienbar; der Text steht trotzdem im HTML (gut für Google). Anker pro Methode: /angebot#<kurzname> */
export function MethodsAccordion({ methods }: { methods: Method[] }) {
  return (
    <ul className="reveal-row flex flex-col gap-3">
      {methods.map((m) => (
        <li key={m._key} id={methodAnchor(m.name)} className="reveal scroll-mt-28">
          <details className="method-item group overflow-hidden rounded-3xl border border-line bg-white open:border-sage/40 open:shadow-[0_12px_30px_-18px_rgb(9_45_92/0.35)]">
            <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 sm:px-7 sm:py-5 [&::-webkit-details-marker]:hidden">
              {/* Häkchen wie bei «Wann ist Hundetherapie sinnvoll?» */}
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sage-light text-sage" aria-hidden>
                <svg viewBox="0 0 20 20" className="size-5">
                  <path d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <h3 className="flex-1 font-display text-2xl font-semibold text-navy sm:text-3xl">{m.name}</h3>
              <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-navy transition-transform duration-300 group-open:rotate-180" aria-hidden>
                <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
            <MethodBody method={m} />

          </details>
        </li>
      ))}
    </ul>
  );
}

/** Aufgeklappte Methode: Text, daneben (Handy: darunter) bis zu zwei Bilder untereinander */
function MethodBody({ method: m }: { method: Method }) {
  const images = [m.image, m.image2].filter((image) => image != null);
  return (
    <div className={`grid gap-6 px-5 pb-6 sm:px-7 sm:pb-7 ${images.length ? "md:grid-cols-[1fr_16rem]" : ""}`}>
      {m.text && <p className="whitespace-pre-line text-lg leading-relaxed text-muted">{m.text}</p>}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-1">
          {images.map((image, i) => (
            <Photo
              key={i}
              image={image}
              alt={images.length > 1 ? `${m.name} (Bild ${i + 1})` : m.name}
              sizes="(min-width: 768px) 16rem, 50vw"
              crop={{ width: 640, height: 480 }}
              className={`aspect-[4/3] rounded-2xl ${images.length === 1 ? "col-span-2 md:col-span-1" : ""}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Kurzname einer Methode für Anker-Links, z. B. «Manuelle Lymphdrainage» → manuelle-lymphdrainage */
export function methodAnchor(name: string) {
  return name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Abschluss jeder Seite: Melindas Ziel, Knopf zur Anfrage, Hinweis zur tierärztlichen Betreuung */
export function CtaBand({ settings }: { settings: SiteSettings }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="flex flex-col items-center gap-6 rounded-[2rem] bg-navy px-6 py-14 text-center text-white sm:px-16">
        {settings.goal && <p className="reveal max-w-3xl font-display text-3xl font-medium leading-snug sm:text-4xl">{settings.goal}</p>}
        <Link href={requestHref} className="btn-light">
          Termin anfragen
        </Link>
      </div>
    </section>
  );
}

/** Seitentitel der Unterseiten */
export function PageHeader({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string | null }) {
  return (
    <div className="hero-in mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-3 max-w-4xl font-display text-5xl font-semibold leading-[1.05] text-navy sm:text-6xl">{title}</h1>
      {intro && <p className="mt-5 max-w-3xl text-lg text-muted sm:text-xl">{intro}</p>}
    </div>
  );
}
