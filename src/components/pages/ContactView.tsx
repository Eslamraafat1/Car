"use client";

import { useState, type FormEvent } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import dynamic from "next/dynamic";
import PageHeader from "@/components/automotive/PageHeader";
import Reveal from "@/components/ui/Reveal";
import { CITIES } from "@/lib/cities";
import TestDriveBooking from "@/components/automotive/TestDriveBooking";
import OpenNow from "@/components/automotive/OpenNow";
import FaqSection from "@/components/automotive/FaqSection";

const Globe = dynamic(() => import("@/components/three/Globe"), { ssr: false });
import { C } from "@/lib/content";
import { useLang } from "@/lib/i18n";

const TOPICS = [
  { ar: "شراء سيارة", en: "Buying a car" },
  { ar: "حجز تجربة قيادة", en: "Book a test drive" },
  { ar: "بيع أو استبدال سيارتي", en: "Sell or trade in" },
  { ar: "الصيانة والضمان", en: "Service & warranty" },
  { ar: "شراكة تجارية", en: "Partnership" },
] as const;

const CONTACT_EMAIL = "hello@evay.example";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "required" | "email" | "sent";

export default function ContactView() {
  const { t } = useLang();
  const [status, setStatus] = useState<Status>("idle");
  const [city, setCity] = useState(0);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });

  const update = (key: keyof typeof form) => (event: { target: { value: string } }) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    if (status !== "idle") setStatus("idle");
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const { name, email, subject, message } = form;
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setStatus("required");
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setStatus("email");
      return;
    }

    const body = encodeURIComponent(`${message.trim()}\n\n— ${name.trim()} (${email.trim()})`);
    const mailSubject = encodeURIComponent(subject.trim());
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${mailSubject}&body=${body}`;
    setStatus("sent");
  };

  const fields = [
    { key: "name", label: C.pages.contact.name, type: "text", required: true, autoComplete: "name" },
    { key: "email", label: C.pages.contact.email, type: "email", required: true, autoComplete: "email" },
    { key: "subject", label: C.pages.contact.subject, type: "text", required: true, autoComplete: "off" },
  ] as const;

  const inputClass =
    "mt-2 w-full rounded-xl border border-line bg-ink px-4 py-3 text-[0.92rem] text-fog outline-none transition-colors duration-300 placeholder:text-dim focus:border-volt";

  return (
    <>
      <PageHeader
        eyebrow={C.pages.contact.eyebrow}
        title={C.pages.contact.title}
        body={C.pages.contact.body}
      />

      <section className="bg-ink pt-12 lg:pt-16" aria-label={t(C.pages.contact.eyebrow)}>
        <div className="mx-auto mb-4 w-full max-w-[1400px] px-4 sm:px-6 lg:px-10"><OpenNow /></div>
        <ul className="mx-auto grid w-full max-w-[1400px] gap-3 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:gap-4 lg:px-10">
          {[
            { Icon: Mail, label: C.pages.contact.email, value: C.contactInfo.email, href: `mailto:${C.contactInfo.email}`, ltr: true },
            { Icon: Phone, label: { ar: "الهاتف", en: "Phone" }, value: C.contactInfo.phone.en, href: `tel:${C.contactInfo.phone.en.replace(/\s/g, "")}`, ltr: true },
            { Icon: MapPin, label: C.pages.contact.studio, value: t(C.contactInfo.address), href: undefined, ltr: false },
            { Icon: Clock, label: C.pages.contact.hours, value: t(C.pages.contact.hoursValue), href: undefined, ltr: false },
          ].map(({ Icon, label, value, href, ltr }, i) => {
            const body = (
              <>
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-volt/12 text-volt transition-all duration-500 group-hover:rotate-[-8deg] group-hover:scale-110 group-hover:bg-volt group-hover:text-on-volt"><Icon className="size-5" strokeWidth={1.8} /></span>
                <span className="mt-4 block text-[0.74rem] text-dim">{t(label)}</span>
                <span className="mt-1 block break-words font-display text-[0.98rem] font-semibold text-fog" dir={ltr ? "ltr" : undefined}>{value}</span>
              </>
            );
            const cls = "group block h-full rounded-[22px] hairline bg-ink-2 p-5 transition-all duration-500 hover:-translate-y-1.5 hover:border-volt/60";
            return (
              <li key={i}>
                <Reveal delay={i * 0.07} className="h-full">
                  {href ? <a href={href} className={cls}>{body}</a> : <div className={cls}>{body}</div>}
                </Reveal>
              </li>
            );
          })}
        </ul>
      </section>

      <TestDriveBooking />

      <section className="contact-studio relative isolate overflow-hidden bg-ink py-16 lg:py-24" aria-label={t(C.pages.contact.eyebrow)}>
        <div className="pointer-events-none absolute -end-32 top-20 size-[32rem] rounded-full border border-[#2fd11f]/10" aria-hidden="true" />
        <div className="mx-auto grid w-full max-w-[1400px] gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-7">
            <form onSubmit={onSubmit} noValidate className="rounded-[24px] hairline bg-ink-2 p-6 lg:p-8">
              <div className="mb-7 flex items-center justify-between gap-4 border-b border-line pb-5">
                <div><p className="eyebrow text-[#2fd11f]">EVAY / INBOX</p><p className="mt-2 text-sm text-mist">{t({ ar: "رسالة واحدة تكفي لنبدأ.", en: "One note is all it takes to get started." })}</p></div>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[#2fd11f]/35 text-[#2fd11f]"><Mail className="size-4" aria-hidden="true" /></span>
              </div>
              <p className="text-[0.78rem] text-dim">{t({ ar: "أنا مهتم بـ", en: "I'm interested in" })}</p>
              <div className="mb-6 mt-3 flex flex-wrap gap-2" role="group" aria-label={t({ ar: "نوع الطلب", en: "Request type" })}>
                {TOPICS.map((topic) => {
                  const selected = form.subject === t(topic);
                  return (
                    <button
                      key={topic.en}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setForm((prev) => ({ ...prev, subject: t(topic) }));
                        if (status !== "idle") setStatus("idle");
                      }}
                      className={`h-10 rounded-full border px-4 text-[0.82rem] font-medium transition-all duration-300 ${selected ? "border-transparent bg-volt text-on-volt" : "border-line text-mist hover:border-volt hover:text-fog"}`}
                    >
                      {t(topic)}
                    </button>
                  );
                })}
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {fields.map((field) => (
                  <div
                    key={field.key}
                    className={field.key === "subject" ? "sm:col-span-2" : undefined}
                  >
                    <label
                      htmlFor={`contact-${field.key}`}
                      className="text-[0.78rem] tracking-wider text-dim"
                    >
                      {t(field.label)}
                      {field.required && <span className="ms-1 text-volt">*</span>}
                    </label>
                    <input
                      id={`contact-${field.key}`}
                      name={field.key}
                      type={field.type}
                      required={field.required}
                      autoComplete={field.autoComplete}
                      placeholder={t(C.pages.contact.ph[field.key])}
                      value={form[field.key]}
                      onChange={update(field.key)}
                      className={inputClass}
                    />
                  </div>
                ))}

                <div className="sm:col-span-2">
                  <label
                    htmlFor="contact-message"
                    className="text-[0.78rem] tracking-wider text-dim"
                  >
                    {t(C.pages.contact.message)}
                    <span className="ms-1 text-volt">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    rows={5}
                    placeholder={t(C.pages.contact.ph.message)}
                    value={form.message}
                    onChange={update("message")}
                    className={`${inputClass} resize-y`}
                  />
                </div>
              </div>

              <div
                className="mt-5 min-h-6"
                role={status === "idle" ? undefined : "status"}
                aria-live="polite"
              >
                {status === "required" && (
                  <p className="text-[0.82rem] text-ember">{t(C.pages.contact.errorRequired)}</p>
                )}
                {status === "email" && (
                  <p className="text-[0.82rem] text-ember">{t(C.pages.contact.errorEmail)}</p>
                )}
                {status === "sent" && (
                  <p className="text-[0.82rem] text-volt">{t(C.pages.contact.sent)}</p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-fog px-7 text-[0.88rem] font-semibold text-ink transition-transform duration-300 hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
                >
                  {t(C.pages.contact.submit)}
                </button>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2 text-[0.85rem] text-mist underline-offset-4 transition-colors duration-300 hover:text-fog hover:underline"
                >
                  <Mail className="size-4" aria-hidden="true" />
                  {t(C.pages.contact.mailTo)}
                </a>
              </div>

              <p className="mt-6 border-t border-line pt-5 text-[0.75rem] leading-relaxed text-dim">
                {t(C.pages.contact.demoNote)}
              </p>
            </form>
          </div>

          <aside className="flex flex-col gap-5 lg:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] hairline bg-ink-2 sm:aspect-[16/10]">
              <Globe focus={city} />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-ink-2 to-transparent p-5">
                <span className="eyebrow text-mist">{t(C.pages.contact.studio)}</span>
                <span className="text-[0.8rem] text-fog">{t(C.contactInfo.address)}</span>
              </div>
            </div>

            <div className="rounded-[24px] hairline bg-ink-2 p-5 sm:p-6">
              <p className="eyebrow text-mist">{t({ ar: "أين نعمل", en: "Where we work" })}</p>
              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t({ ar: "المدن", en: "Cities" })}>
                {CITIES.map((c, i) => (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={city === i}
                    onClick={() => setCity(i)}
                    className={`h-10 rounded-full border px-4 text-[0.82rem] font-medium transition-all duration-300 ${city === i ? "border-transparent bg-volt text-on-volt" : "border-line text-mist hover:border-volt hover:text-fog"}`}
                  >
                    {t(c.name)}
                  </button>
                ))}
              </div>
              <div className="mt-5 border-t border-line pt-4" aria-live="polite">
                <p className="font-display text-lg font-semibold text-fog">{t(CITIES[city].name)}</p>
                <p className="mt-1 text-[0.88rem] text-mist">{t(CITIES[city].role)}</p>
                <p className="mt-3 text-[0.78rem] text-dim">{t(C.pages.contact.hours)}</p>
                <p className="mt-0.5 text-[0.9rem] text-fog">{t(CITIES[city].hours)}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <FaqSection />
    </>
  );
}
