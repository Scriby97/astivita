import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// 1×1-PNG für Bilder vom (Fantasie-)Sanity-CDN der Testdaten
const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

/** Fängt alles ab, was nach aussen geht; liefert die Formulare, die an Melinda gegangen wären */
async function mockServices(page: Page, { formsFail = false } = {}) {
  const forms: Record<string, string>[] = [];
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  await page.route("https://api.web3forms.com/**", async (route) => {
    forms.push(JSON.parse(route.request().postData()!));
    await route.fulfill({ json: formsFail ? { success: false, message: "Testfehler" } : { success: true } });
  });
  await page.route("https://cdn.sanity.io/**", (route) => route.fulfill({ body: pixel, contentType: "image/png" }));
  return forms;
}

// Barrierefreiheit (WCAG 2.1 AA) aller Seiten
for (const path of ["/", "/angebot", "/ueber-mich", "/kontakt", "/impressum", "/datenschutz", "/gibt-es-nicht"]) {
  test(`Barrierefreiheit ${path}`, async ({ page }) => {
    await mockServices(page);
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}

test("Menü führt zu allen Seiten", async ({ page, isMobile }) => {
  await mockServices(page);
  await page.goto("/");
  for (const [label, heading] of [
    ["Angebot", "Ganzheitliche Therapie für deinen Hund"],
    ["Über mich", "Fachwissen trifft auf Einfühlungsvermögen"],
    ["Kontakt", "Termin anfragen"],
  ]) {
    if (isMobile) {
      await page.getByRole("button", { name: "Menü öffnen" }).click();
      await page.getByRole("navigation", { name: "Menü" }).getByRole("link", { name: label }).click();
    } else {
      await page.getByRole("navigation", { name: "Hauptmenü" }).getByRole("link", { name: label }).click();
    }
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
});

test("SEO: Beschreibungen und Praxisangaben für Google", async ({ page }) => {
  await mockServices(page);
  await page.goto("/");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S{10,}/);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data).toMatchObject({
    "@type": "LocalBusiness",
    name: "Astivita Hundetherapie",
    telephone: "079 000 00 00",
    address: { streetAddress: "Teststrasse 1", postalCode: "5607", addressLocality: "Uezwil", addressCountry: "CH" },
  });
  expect(data.hasOfferCatalog.itemListElement).toHaveLength(2);
  await page.goto("/angebot");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "Hundetherapie in Uezwil AG: Testmassage und Testtraining.");
});

test("Startseite zeigt Texte, Methoden und Bilder aus dem Studio", async ({ page }) => {
  await mockServices(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hundetherapie – für mehr Bewegungsfreude und Lebensqualität");
  await expect(page.getByText("Bei orthopädischen und neurologischen Beschwerden")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Testmassage" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Hund bei der Massage" })).toBeVisible();
  // Hinweis zur tierärztlichen Betreuung nur auf der Kontaktseite
  await expect(page.getByText("ersetzt keine tierärztliche Diagnose")).toHaveCount(0);
  // «Über mich»: auf der Startseite nur der Kurztext, der ganze Text auf der eigenen Seite
  await expect(page.getByText("Kurz über mich für die Startseite.")).toBeVisible();
  await expect(page.getByText(/Eine fundierte veterinärmedizinische Ausbildung/)).toHaveCount(0);
  await page.getByRole("link", { name: "Mehr über mich" }).click();
  await expect(page.getByText(/Eine fundierte veterinärmedizinische Ausbildung/)).toBeVisible();
});

test("Knopf «Termin anfragen» führt zum Formular", async ({ page }) => {
  await mockServices(page);
  await page.goto("/angebot");
  await page.getByRole("main").getByRole("link", { name: "Termin anfragen" }).click();
  await expect(page).toHaveURL(/\/kontakt#anfrage$/);
  await expect(page.getByRole("heading", { name: "Anfrage", exact: true })).toBeVisible();
});

/** Füllt den ganzen Fragebogen aus (wahlweise Hündin, eine Gesundheitsfrage mit «ja») */
async function fillRequest(page: Page, { female = false, healthYes = -1 } = {}) {
  await page.getByLabel("Dein Name").fill("Test Halterin");
  await page.getByLabel("Telefon").fill("079 123 45 67");
  await page.getByLabel("E-Mail").fill("halterin@example.ch");
  await page.getByLabel("Worum geht es?").selectOption("Erster Termin");
  await page.getByLabel("Name deines Hundes").fill("Bello");
  await page.getByLabel("Rasse").fill("Labrador");
  await page.getByLabel("Alter").fill("9 Jahre");
  await page.getByLabel("Gewicht (ca.)").fill("32 kg");
  const sex = page.getByRole("group", { name: "Geschlecht" });
  await sex.getByLabel(female ? "Hündin" : "Rüde").check();
  await sex.getByLabel("kastriert / sterilisiert").check();
  if (female) await page.getByRole("group", { name: /läufig oder trächtig/ }).getByLabel("nein, nichts davon").check();
  await page.getByLabel("Was ist das Problem?").fill("Lahmt hinten rechts.");
  await page.getByRole("group", { name: "Seit wann?" }).getByLabel("schleichend").check();
  await page.getByLabel("Seit wann ungefähr?").fill("3 Wochen");
  await page.getByRole("group", { name: "Hat dein Hund Schmerzen?" }).getByLabel("weiss nicht").check();
  await page.getByRole("group", { name: "Tierärztlich abgeklärt?" }).getByLabel("ja").check();
  await page.getByLabel("Tierarztpraxis").fill("Tierarztpraxis Muster, Wohlen");
  await page.getByLabel(/Rücksprache halten/).check();
  const items = page.getByRole("list").filter({ hasText: "Krampfanfälle" }).getByRole("group");
  for (let i = 0; i < (await items.count()); i++) {
    await items.nth(i).getByLabel(i === healthYes ? "ja" : "nein", { exact: true }).check();
  }
}

test("Kontaktseite: Preise, Bezahlung, Hinweis und tierärztlicher Hinweis aus dem Studio", async ({ page }) => {
  await mockServices(page);
  await page.goto("/kontakt");
  const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Testbehandlung" }) });
  await expect(card.getByText("CHF 80.–")).toBeVisible();
  await expect(card.getByText("ca. 90 Minuten")).toBeVisible();
  await expect(page.getByText("bar oder mit TWINT")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Testhinweis" })).toBeVisible();
  await expect(page.getByText("ersetzt keine tierärztliche Diagnose")).toHaveCount(1);
});

test("Terminanfrage mit Fragebogen geht vollständig an Melinda", async ({ page }) => {
  const forms = await mockServices(page);
  await page.goto("/kontakt");
  // Pflichtfelder: leer absenden geht nicht
  await page.getByRole("button", { name: "Anfrage senden" }).click();
  expect(forms).toHaveLength(0);

  await fillRequest(page, { female: true, healthYes: 6 });
  await page.getByLabel("Was / seit wann?").fill("Schmerzmittel seit 1 Woche");
  await page.getByLabel(/Wann passt es dir/).fill("Dienstagnachmittag");
  await page.getByRole("button", { name: "Anfrage senden" }).click();
  await expect(page.getByRole("heading", { name: "Danke für deine Anfrage!" })).toBeVisible();
  await expect(page.getByText(/2 Stunden vor der Therapie nicht mehr füttern/)).toBeVisible();
  expect(forms[0]).toMatchObject({
    subject: "Terminanfrage: Bello (Erster Termin) von Test Halterin",
    email: "halterin@example.ch",
    Telefon: "079 123 45 67",
    Hund: "Bello",
    Rasse: "Labrador",
    Alter: "9 Jahre",
    "Gewicht (ca.)": "32 kg",
    Geschlecht: "Hündin, kastriert / sterilisiert",
    "Läufig / trächtig": "nein, nichts davon",
    Problem: "Lahmt hinten rechts.",
    "Seit wann": "schleichend, seit 3 Wochen",
    Schmerzen: "weiss nicht",
    "Tierärztlich abgeklärt": "ja – Praxis: Tierarztpraxis Muster, Wohlen",
    "Rücksprache mit Tierarzt erlaubt": "ja",
    "Wichtig für die Behandlung": "Bitte beachten: Medikamente (auch Schmerzmittel)",
    "Medikamente (auch Schmerzmittel)": "ja – Schmerzmittel seit 1 Woche",
    Krampfanfälle: "nein",
    Wunschtermine: "Dienstagnachmittag",
  });
});

test("Folgetermin: nur Angaben, die sich ändern können, sind Pflicht", async ({ page }) => {
  const forms = await mockServices(page);
  await page.goto("/kontakt");
  await page.getByLabel("Worum geht es?").selectOption("Folgetermin");
  await page.getByLabel("Dein Name").fill("Test Halterin");
  await page.getByLabel("Telefon").fill("079 123 45 67");
  await page.getByLabel("E-Mail").fill("halterin@example.ch");
  await page.getByLabel("Name deines Hundes").fill("Bello");
  await page.getByLabel("Was hat sich seit dem letzten Termin verändert?").fill("Läuft besser.");
  await page.getByRole("group", { name: /Schmerzen/ }).getByLabel("nein").check();
  // Sicherheitsfragen bleiben Pflicht: ohne sie wird nichts gesendet
  await page.getByRole("button", { name: "Anfrage senden" }).click();
  expect(forms).toHaveLength(0);
  const items = page.getByRole("list").filter({ hasText: "Krampfanfälle" }).getByRole("group");
  for (let i = 0; i < (await items.count()); i++) await items.nth(i).getByLabel("nein", { exact: true }).check();
  await page.getByRole("button", { name: "Anfrage senden" }).click();
  await expect(page.getByRole("heading", { name: "Danke für deine Anfrage!" })).toBeVisible();
  expect(forms[0]).toMatchObject({
    subject: "Terminanfrage: Bello (Folgetermin) von Test Halterin",
    Rasse: "–",
    Geschlecht: "–",
    "Veränderung seit dem letzten Termin": "Läuft besser.",
    "Seit wann": "–",
    Schmerzen: "nein",
    "Tierärztlich abgeklärt": "–",
    "Wichtig für die Behandlung": "überall «nein»",
  });
});

test("Allgemeine Frage: ohne Fragebogen", async ({ page }) => {
  const forms = await mockServices(page);
  await page.goto("/kontakt");
  await page.getByLabel("Worum geht es?").selectOption("Allgemeine Frage");
  await expect(page.getByText("Wichtig für eine sichere Behandlung")).toHaveCount(0);
  await page.getByLabel("Dein Name").fill("Test Halterin");
  await page.getByLabel("E-Mail").fill("halterin@example.ch");
  await page.getByLabel("Deine Frage").fill("Machst du auch Hausbesuche?");
  await page.getByRole("button", { name: "Anfrage senden" }).click();
  await expect(page.getByRole("heading", { name: "Danke für deine Anfrage!" })).toBeVisible();
  expect(forms[0]).toMatchObject({
    subject: "Allgemeine Frage von Test Halterin",
    Telefon: "–",
    Frage: "Machst du auch Hausbesuche?",
  });
});

test("Fehler beim Senden: Hinweis, Eingaben bleiben stehen", async ({ page }) => {
  await mockServices(page, { formsFail: true });
  await page.goto("/kontakt");
  await fillRequest(page);
  await page.getByRole("button", { name: "Anfrage senden" }).click();
  await expect(page.getByText("Die Anfrage konnte nicht gesendet werden.")).toBeVisible();
  await expect(page.getByLabel("Name deines Hundes")).toHaveValue("Bello");
});

test("Impressum und Datenschutz mit Kontaktangaben aus dem Studio", async ({ page }) => {
  await mockServices(page);
  await page.goto("/impressum");
  await expect(page.getByText("Inhaberin: Test Therapeutin")).toBeVisible();
  await expect(page.getByRole("main").getByText("5607 Uezwil")).toBeVisible();
  // Postadresse nur im Impressum, im Footer nur die Praxis
  await expect(page.getByRole("main").getByText(/Postadresse: Postweg 2/)).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByText(/Praxis: Teststrasse 1/)).toBeVisible();
  await expect(footer.getByText(/Postweg/)).toHaveCount(0);
  await page.goto("/datenschutz");
  await expect(page.getByRole("heading", { name: "Terminanfrage und Kontakt" })).toBeVisible();
});

test("Angebot: Methoden als Akkordeon, Karte auf der Startseite öffnet die passende Methode", async ({ page }) => {
  await mockServices(page);
  await page.goto("/angebot");
  const massage = page.locator("details", { has: page.getByRole("heading", { name: "Testmassage" }) });
  // Zu Beginn zugeklappt: Text nicht sichtbar, Klick auf den Titel klappt auf und wieder zu
  await expect(massage.getByText("Lockert die Muskeln.")).toBeHidden();
  await massage.locator("summary").click();
  await expect(massage.getByText("Lockert die Muskeln.")).toBeVisible();
  await expect(massage.getByRole("img", { name: "Massage", exact: true })).toBeVisible();
  await expect(massage.getByRole("img", { name: "Massage am Rücken" })).toBeVisible();
  await massage.locator("summary").click();
  await expect(massage.getByText("Lockert die Muskeln.")).toBeHidden();

  // Von der Startseite: Karte «Testtraining» → /angebot#testtraining, dort schon aufgeklappt
  await page.goto("/");
  await page.getByRole("link", { name: /Testtraining/ }).click();
  await expect(page).toHaveURL(/\/angebot#testtraining$/);
  await expect(page.locator("#testtraining details")).toHaveAttribute("open", "");
  await expect(page.getByText("Mehr Kraft und Koordination.")).toBeVisible();
});
