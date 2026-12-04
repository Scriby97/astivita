"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { inputClass, sendForm, web3formsKey } from "@/lib/web3forms";

type Status = "idle" | "sending" | "success" | "error";

// Abschnitt 4 des Fragebogens: «Wichtig für eine sichere Behandlung»
export const healthItems = [
  "Operation in den letzten 3 Monaten",
  "Implantate (Platten, Schrauben, Gold)",
  "Tumore / Krebs (auch Verdacht)",
  "Herz- / Kreislauferkrankung",
  "Krampfanfälle",
  "Akut krank, Fieber oder offene Wunden",
  "Medikamente (auch Schmerzmittel)",
  "Hat schon geschnappt oder gebissen",
];

const notice =
  "2 Stunden vor der Therapie nicht mehr füttern. Tierarztberichte und Röntgenbilder bitte mitbringen. Den ausführlichen Anamnesebogen erhältst du mit der Terminbestätigung. Die Therapie ersetzt keine tierärztliche Abklärung.";

const optional = <span className="font-normal text-muted">(optional)</span>;

type Kind = "first" | "followUp" | "question";
/** Die Anliegen kommen aus dem Studio; erkannt wird «Folgetermin» bzw. «Frage» am Wortlaut, alles andere gilt als erster Termin */
export function requestKind(type: string): Kind {
  const t = type.toLowerCase();
  if (t.includes("folge")) return "followUp";
  if (t.includes("frage")) return "question";
  return "first";
}
const labelClass = "flex flex-col gap-1 text-sm font-medium";

// Terminanfrage mit Fragebogen (wie Melindas Papierformular): geht per E-Mail an Melinda (Web3Forms),
// sie meldet sich mit einem Terminvorschlag
export function RequestForm({ requestTypes }: { requestTypes: string[] }) {
  const [status, setStatus] = useState<Status>("idle");
  const [type, setType] = useState(requestTypes[0] ?? "");
  const kind = requestKind(type);
  const [sex, setSex] = useState("");
  const [vet, setVet] = useState("");
  const [health, setHealth] = useState<Record<number, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    const get = (key: string) => String(form.get(key) ?? "").trim();
    const or = (value: string) => value || "–";
    const healthLines = healthItems.map((item, i) => [item, get(`health${i}`) === "ja" ? `ja – ${get(`health${i}Detail`)}` : "nein"] as const);
    const flagged = healthLines.filter(([, answer]) => answer !== "nein").map(([item]) => item);
    try {
      if (kind === "question") {
        await sendForm({
          subject: `${get("type")} von ${get("name")}`,
          botcheck: form.get("botcheck"),
          Anliegen: get("type"),
          Name: get("name"),
          Telefon: or(get("phone")),
          email: get("email"),
          Frage: get("question"),
        });
        setStatus("success");
        return;
      }
      if (kind === "followUp") {
        await sendForm({
          subject: `Terminanfrage: ${get("dog")} (${get("type")}) von ${get("name")}`,
          botcheck: form.get("botcheck"),
          Anliegen: get("type"),
          Name: get("name"),
          Telefon: get("phone"),
          email: get("email"),
          Hund: get("dog"),
          "Neues seit dem letzten Termin": or(get("news")),
          Wunschtermine: or(get("dates")),
        });
        setStatus("success");
        return;
      }
      await sendForm({
        subject: `Terminanfrage: ${get("dog")} (${get("type")}) von ${get("name")}`,
        botcheck: form.get("botcheck"),
        Anliegen: get("type"),
        // 1 Halterin / Halter
        Name: get("name"),
        Telefon: get("phone"),
        email: get("email"),
        // 2 Hund
        Hund: get("dog"),
        Rasse: get("breed"),
        Alter: get("age"),
        "Gewicht (ca.)": get("weight"),
        Geschlecht: [get("sex"), form.get("neutered") ? "kastriert / sterilisiert" : "nicht kastriert / sterilisiert"].join(", "),
        ...(get("sex") === "Hündin" && { "Läufig / trächtig": get("female") }),
        // 3 Grund der Anfrage
        Problem: get("problem"),
        "Seit wann": [get("onset"), get("since")].filter(Boolean).join(", seit "),
        Schmerzen: get("pain"),
        "Tierärztlich abgeklärt":
          get("vet") === "ja" ? `ja – Praxis: ${get("vetPractice")}` : "nein",
        "Rücksprache mit Tierarzt erlaubt": form.get("vetContact") ? "ja" : "nein",
        // 4 Wichtig für eine sichere Behandlung
        "Wichtig für die Behandlung": flagged.length ? `Bitte beachten: ${flagged.join(", ")}` : "überall «nein»",
        ...Object.fromEntries(healthLines),
        Wunschtermine: get("dates") || "–",
      });
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div id="anfrage" className="flex flex-col gap-3 rounded-3xl bg-white p-8 shadow-sm" role="status">
        <h2 className="font-display text-4xl font-semibold text-navy">Danke für deine Anfrage!</h2>
        <p className="text-muted">Ich melde mich so bald wie möglich bei dir, um einen Termin zu vereinbaren.</p>
        {kind !== "question" && (
          <p className="rounded-2xl bg-sage-light p-4 text-sm text-ink">
            <strong>Bitte beachten:</strong> {notice}
          </p>
        )}
      </div>
    );
  }

  return (
    <form id="anfrage" onSubmit={handleSubmit} className="flex flex-col gap-8 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-3xl font-semibold text-navy">Anfrage</h2>
        <p className="text-sm text-muted">
          {kind === "question"
            ? "Schreib mir deine Frage, ich melde mich bei dir."
            : kind === "followUp"
              ? "Für einen Folgetermin genügt der Name deines Hundes – die übrigen Angaben habe ich vom ersten Termin."
              : "Bitte fülle die Anfrage vollständig aus. Nur so kann ich den Termin passend planen und deinen Hund sicher behandeln."}
        </p>
      </div>
      {!web3formsKey && (
        <p className="rounded-xl bg-yellow-100 p-3 text-sm text-yellow-900">NEXT_PUBLIC_WEB3FORMS_KEY fehlt – das Formular kann noch nicht versendet werden.</p>
      )}

      <Section number={1} title="Halterin / Halter">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Dein Name
            <input name="name" required autoComplete="name" className={inputClass} />
          </label>
          <label className={labelClass}>
            {kind === "question" ? <span>Telefon {optional}</span> : "Telefon"}
            <input name="phone" type="tel" required={kind !== "question"} autoComplete="tel" className={inputClass} />
          </label>
          <label className={labelClass}>
            E-Mail
            <input name="email" type="email" required autoComplete="email" className={inputClass} />
          </label>
          <label className={labelClass}>
            Worum geht es?
            <select name="type" className={inputClass} value={type} onChange={(e) => setType(e.target.value)}>
              {requestTypes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
      </Section>

      {kind === "question" ? (
        <label className={labelClass}>
          Deine Frage
          <textarea name="question" required rows={6} className={inputClass} />
        </label>
      ) : kind === "followUp" ? (
        <>
          <Section number={2} title="Hund">
            <label className={labelClass}>
              Name deines Hundes
              <input name="dog" required className={inputClass} />
            </label>
            <label className={labelClass}>
              <span>Gibt es seit dem letzten Termin etwas Neues? {optional}</span>
              <textarea name="news" rows={4} placeholder="z. B. läuft besser, neue Medikamente, war beim Tierarzt" className={inputClass} />
            </label>
          </Section>
          <DatesField />
        </>
      ) : (
        <>
          <Section number={2} title="Hund">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                Name deines Hundes
                <input name="dog" required className={inputClass} />
              </label>
              <label className={labelClass}>
                Rasse
                <input name="breed" required placeholder="z. B. Labrador oder Mischling" className={inputClass} />
              </label>
              <label className={labelClass}>
                Alter
                <input name="age" required placeholder="z. B. 9 Jahre" className={inputClass} />
              </label>
              <label className={labelClass}>
                Gewicht (ca.)
                <input name="weight" required placeholder="z. B. 30 kg" className={inputClass} />
              </label>
            </div>
            <Choice legend="Geschlecht" name="sex" options={["Rüde", "Hündin"]} onChange={setSex}>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="neutered" className="size-4 accent-navy" />
                kastriert / sterilisiert
              </label>
            </Choice>
            {sex === "Hündin" && <Choice legend="Ist sie aktuell läufig oder trächtig?" name="female" options={["nein, nichts davon", "aktuell läufig", "trächtig"]} />}
          </Section>

          <Section number={3} title="Grund der Anfrage">
            <label className={labelClass}>
              Was ist das Problem?
              <textarea
                name="problem"
                required
                rows={4}
                placeholder="z. B. lahmt hinten links, Nachsorge nach Operation, Fitness im Alter"
                className={inputClass}
              />
            </label>
            <Choice legend="Seit wann?" name="onset" options={["plötzlich", "schleichend"]}>
              <label className="flex min-w-48 flex-1 items-center gap-2">
                <span className="shrink-0">seit</span>
                <input name="since" required aria-label="Seit wann ungefähr?" placeholder="z. B. 3 Wochen" className={inputClass} />
              </label>
            </Choice>
            <Choice legend="Hat dein Hund Schmerzen?" name="pain" options={["nein", "ja", "weiss nicht"]} />
            <Choice legend="Tierärztlich abgeklärt?" name="vet" options={["nein", "ja"]} onChange={setVet}>
              {vet === "ja" && (
                <label className="flex min-w-48 flex-1 items-center gap-2">
                  <span className="shrink-0">Praxis</span>
                  <input name="vetPractice" required aria-label="Tierarztpraxis" placeholder="Name und Ort" className={inputClass} />
                </label>
              )}
            </Choice>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="vetContact" className="size-4 accent-navy" />
              Melinda darf bei Bedarf mit meiner Tierärztin / meinem Tierarzt Rücksprache halten.
            </label>
          </Section>

          <Section number={4} title="Wichtig für eine sichere Behandlung">
            <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {healthItems.map((item, i) => (
                <li key={item} className="flex flex-col gap-3 px-4 py-3">
                  {/* Handy: Frage immer über den Antworten (gleich bei kurzen und langen Fragen), ab Tablet in einer Zeile */}
                  <fieldset className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                    <legend className="float-left text-sm font-medium">{item}</legend>
                    <span className="flex gap-5 text-sm">
                      {["nein", "ja"].map((answer) => (
                        <label key={answer} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`health${i}`}
                            value={answer}
                            required
                            onChange={() => setHealth((h) => ({ ...h, [i]: answer }))}
                            className="size-4 accent-navy"
                          />
                          {answer}
                        </label>
                      ))}
                    </span>
                  </fieldset>
                  {health[i] === "ja" && (
                    <label className={labelClass}>
                      Was / seit wann?
                      <input name={`health${i}Detail`} required className={inputClass} />
                    </label>
                  )}
                </li>
              ))}
            </ul>
          </Section>

          <DatesField />
        </>
      )}

      <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" />
      {kind !== "question" && (
        <p className="rounded-2xl bg-sage-light p-4 text-sm text-ink">
          <strong>Bitte beachten:</strong> {notice}
        </p>
      )}
      <p className="text-sm text-muted">
        Deine Angaben verwende ich nur für deine Anfrage und die Behandlung deines Hundes, siehe{" "}
        <Link href="/datenschutz" className="text-navy underline decoration-navy/30 underline-offset-2 hover:decoration-navy">
          Datenschutz
        </Link>
        .
      </p>

      {status === "error" && (
        <p className="text-sm font-semibold text-red-800">
          Die Anfrage konnte nicht gesendet werden. Bitte versuche es nochmals oder schreib mir direkt eine E-Mail.
        </p>
      )}
      <button type="submit" disabled={status === "sending" || !web3formsKey} className="btn-primary self-start disabled:opacity-50">
        {status === "sending" ? "Wird gesendet …" : "Anfrage senden"}
      </button>
    </form>
  );
}

function DatesField() {
  return (
    <label className={labelClass}>
      <span>Wann passt es dir? {optional}</span>
      <input name="dates" placeholder="z. B. Dienstag- oder Donnerstagnachmittag" className={inputClass} />
    </label>
  );
}

function Section({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h3 className="flex items-center gap-3 border-b-2 border-sage/40 pb-2 font-display text-2xl font-semibold text-navy">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage-light font-sans text-base text-sage" aria-hidden>
          {number}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Pflicht-Auswahl (Radioknöpfe) mit optionalem Zusatz in derselben Zeile */
function Choice({
  legend,
  name,
  options,
  onChange,
  required = true,
  children,
}: {
  legend: string;
  required?: boolean;
  name: string;
  options: string[];
  onChange?: (value: string) => void;
  children?: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">
        {legend} {!required && optional}
      </legend>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2">
            <input type="radio" name={name} value={option} required={required} onChange={() => onChange?.(option)} className="size-4 accent-navy" />
            {option}
          </label>
        ))}
        {children}
      </div>
    </fieldset>
  );
}
