import type { Metadata } from "next";
import { RichText } from "@/components/RichText";
import { OpenFromHash } from "@/components/OpenFromHash";
import { CtaBand, Indications, MethodsAccordion, PageHeader } from "@/components/Sections";
import { filled, getSettings } from "@/lib/sanity";
import { offerDescription } from "@/lib/structured-data";

// Beschreibung für Google aus den Methoden im Studio, damit sie nie veraltet
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Angebot",
    description: offerDescription(await getSettings()),
    alternates: { canonical: "/angebot" },
  };
}

export default async function OfferPage() {
  const settings = await getSettings();

  return (
    <>
      <PageHeader eyebrow="Angebot" title={settings.methodsTitle ?? "Angebot"} intro={settings.methodsIntro} />
      {filled(settings.methods) && (
        <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 sm:pb-20">
          <MethodsAccordion methods={settings.methods} />
          <OpenFromHash />
        </section>
      )}
      {settings.offerText && (
        <section className="mx-auto max-w-3xl px-4 pb-16 text-lg text-muted sm:px-6 sm:pb-20">
          <RichText value={settings.offerText} />
        </section>
      )}
      <Indications settings={settings} />
      <CtaBand settings={settings} />
    </>
  );
}
