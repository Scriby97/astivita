import Image from "next/image";
import Link from "next/link";
import { nav, requestHref, type NavLink } from "@/lib/nav";
import { telHref, type SiteSettings } from "@/lib/sanity";

export function Footer({ settings }: { settings: SiteSettings }) {
  const siteName = settings.siteName ?? "Astivita";
  const socials = [
    settings.instagram && { href: settings.instagram, label: "Instagram" },
    settings.facebook && { href: settings.facebook, label: "Facebook" },
  ].filter(Boolean) as NavLink[];
  // Im Footer nur die Praxis-Adresse; die Postadresse steht im Impressum
  const practice = settings.address
    ?.split(/\r?\n/)
    .filter((line) => !/^\s*postadresse/i.test(line))
    .join("\n")
    .trim();

  return (
    <footer className="bg-sage-light text-ink print:hidden">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div className="flex flex-col gap-4">
          <Image
            src="/logo.svg"
            alt={`${siteName} Hundetherapie`}
            width={853}
            height={696}
            className="h-24 w-auto self-start"
            unoptimized
          />
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-semibold text-navy">Seiten</h2>
          <ul className="flex flex-col gap-2">
            {[{ href: "/", label: "Startseite" }, ...nav].map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-navy">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-semibold text-navy">Kontakt</h2>
          {settings.ownerName && <p>{settings.ownerName}</p>}
          {practice && <p className="whitespace-pre-line">{practice}</p>}
          {settings.email && (
            <a href={`mailto:${settings.email}`} className="hover:text-navy">
              {settings.email}
            </a>
          )}
          {settings.phone && (
            <a href={telHref(settings.phone)} className="hover:text-navy">
              {settings.phone}
            </a>
          )}
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {socials.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block rounded-full border border-navy/25 px-3 py-1.5 text-sm hover:border-navy hover:text-navy"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <Link href={requestHref} className="btn-primary mt-2 self-start px-5 py-2.5 text-sm">
            Termin anfragen
          </Link>
        </div>
      </div>
      <div className="border-t border-navy/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {siteName} Hundetherapie
          </p>
          <nav aria-label="Rechtliches" className="flex gap-5">
            <Link href="/impressum" className="hover:text-navy">
              Impressum
            </Link>
            <Link href="/datenschutz" className="hover:text-navy">
              Datenschutz
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
