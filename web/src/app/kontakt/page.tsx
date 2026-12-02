import type { Metadata } from "next";
import { RequestForm } from "@/components/RequestForm";
import { PageHeader } from "@/components/Sections";
import { filled, getSettings, telHref } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "Kontakt & Termin anfragen",
  description: "Termin für die Hundetherapie in Uezwil AG anfragen – Ablauf, Dauer und Preise, kurz das Anliegen schildern, ich melde mich.",
  alternates: { canonical: "/kontakt" },
};

export default async function ContactPage() {
  const settings = await getSettings();
  const requestTypes = filled(settings.requestTypes) ? settings.requestTypes : ["Erster Termin", "Folgetermin", "Allgemeine Frage"];
  const hasNotice = Boolean(settings.noticeTitle || settings.noticeText);

  return (
    <>
      <PageHeader eyebrow="Kontakt" title={settings.contactTitle ?? "Termin anfragen"} intro={settings.contactText} />

      {/* Ablauf, Dauer und Preise – je Behandlung eine Karte, darunter Bezahlung und der Hinweis (z. B. zur Ausbildung) */}
      {(filled(settings.prices) || hasNotice) && (
        <section className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-14 sm:px-6">
          {filled(settings.prices) && (
            <>
              <h2 className="font-display text-3xl font-semibold text-navy sm:text-4xl">{settings.pricesTitle ?? "Ablauf, Dauer und Preise"}</h2>
              <ul className="grid gap-5 md:grid-cols-2">
                {settings.prices.map((p) => (
                  <li key={p._key} className="reveal flex flex-col gap-3 rounded-3xl border border-line bg-white p-6 sm:p-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="font-display text-2xl font-semibold text-navy">{p.name}</h3>
                      {p.price && <p className="font-display text-2xl font-semibold text-sage">{p.price}</p>}
                    </div>
                    {p.duration && (
                      <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <Clock />
                        {p.duration}
                      </p>
                    )}
                    {p.text && <p className="whitespace-pre-line text-muted">{p.text}</p>}
                  </li>
                ))}
              </ul>
              {settings.paymentText && (
                <p className="text-muted">
                  <strong className="font-semibold text-ink">Bezahlung:</strong> {settings.paymentText}
                </p>
              )}
            </>
          )}
          {hasNotice && (
            <div className="reveal flex flex-col gap-2 rounded-3xl bg-sage-light p-6 sm:p-8">
              {settings.noticeTitle && <h2 className="font-display text-2xl font-semibold text-navy">{settings.noticeTitle}</h2>}
              {settings.noticeText && <p className="whitespace-pre-line text-ink">{settings.noticeText}</p>}
            </div>
          )}
        </section>
      )}

      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-20 sm:px-6 lg:grid-cols-[1fr_2fr] lg:gap-14">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 rounded-3xl bg-sage-light p-6">
            <h2 className="font-display text-2xl font-semibold text-navy">Praxis</h2>
            {settings.ownerName && <p>{settings.ownerName}</p>}
            {settings.address && <p className="whitespace-pre-line">{settings.address}</p>}
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy">
                {settings.email}
              </a>
            )}
            {settings.phone && (
              <a href={telHref(settings.phone)} className="font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy">
                {settings.phone}
              </a>
            )}
          </div>
          {settings.disclaimer && <p className="text-sm text-muted">{settings.disclaimer}</p>}
        </div>
        <RequestForm requestTypes={requestTypes} />
      </section>
    </>
  );
}

function Clock() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 text-sage" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <circle cx="10" cy="10" r="8" />
      <path d="M10 5.5V10l3 2" strokeLinecap="round" />
    </svg>
  );
}
