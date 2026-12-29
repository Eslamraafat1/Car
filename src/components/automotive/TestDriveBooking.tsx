"use client";

import Image from "next/image";
import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { CalendarPlus, Mail, Pencil } from "lucide-react";
import { C, type BiStr } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { VEHICLES } from "@/lib/vehicles";
import KineticHeading from "@/components/ui/KineticHeading";
import Reveal from "@/components/ui/Reveal";

const EYEBROW: BiStr = { ar: "احجز تجربة قيادة", en: "Book a test drive" };
const TITLE: BiStr = { ar: "مقعدك جاهز.", en: "YOUR SEAT IS WAITING." };
const SLOTS = ["10:00", "11:30", "13:00", "14:30", "16:00", "17:30"];
const T = {
  car: { ar: "السيارة", en: "Car" } as BiStr,
  day: { ar: "اليوم", en: "Day" } as BiStr,
  time: { ar: "الوقت", en: "Time" } as BiStr,
  name: { ar: "الاسم", en: "Name" } as BiStr,
  phone: { ar: "رقم الجوال", en: "Mobile number" } as BiStr,
  confirm: { ar: "أكّد الحجز", en: "Confirm booking" } as BiStr,
  booked: { ar: "محجوز", en: "Booked" } as BiStr,
  need: { ar: "من فضلك اكتب اسمك ورقم جوالك.", en: "Please add your name and mobile number." } as BiStr,
  pass: { ar: "تذكرة تجربة قيادة", en: "Test-drive pass" } as BiStr,
  cal: { ar: "أضف إلى التقويم", en: "Add to calendar" } as BiStr,
  mail: { ar: "أرسلها بالبريد", en: "Send by email" } as BiStr,
  edit: { ar: "تعديل", en: "Edit" } as BiStr,
  note: { ar: "الحجز طلب مبدئي، وسيؤكده مستشارنا خلال يوم عمل.", en: "This is a request — an advisor confirms it within one business day." } as BiStr,
  hours: { ar: "نعمل من الأحد إلى الخميس", en: "We drive Sunday to Thursday" } as BiStr,
};

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Contact — pick car, day and time, then receive an animated pass you can add to your calendar. */
export default function TestDriveBooking() {
  const { t, lang } = useLang();
  const today = useSyncExternalStore(() => () => {}, () => keyOf(new Date()), () => "");
  const [carSlug, setCarSlug] = useState(VEHICLES[0].slug);
  const [dayKey, setDayKey] = useState("");
  const [slot, setSlot] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState(false);
  const [ticket, setTicket] = useState<null | { id: string }>(null);

  const days = useMemo(() => {
    if (!today) return [];
    const out: Date[] = [];
    const d = new Date(`${today}T12:00:00`);
    while (out.length < 7) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() <= 4) out.push(new Date(d)); // Sunday–Thursday
    }
    return out;
  }, [today]);

  const car = VEHICLES.find((v) => v.slug === carSlug) ?? VEHICLES[0];
  const activeDay = dayKey || (days[0] ? keyOf(days[0]) : "");
  const dayDate = days.find((d) => keyOf(d) === activeDay);
  const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", opts);
  const isBooked = (k: string, s: string) => hash(`${k}-${s}`) % 5 === 0;
  const activeSlot = slot && !isBooked(activeDay, slot) ? slot : SLOTS.find((s) => !isBooked(activeDay, s)) ?? "";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || phone.replace(/\D/g, "").length < 7) return setErr(true);
    setErr(false);
    setTicket({ id: `EV-${hash(`${carSlug}${activeDay}${activeSlot}${name}`).toString(36).toUpperCase().slice(0, 5)}` });
  };

  const summary = () => `${car.brand} ${car.model} — ${dayDate ? fmt(dayDate, { weekday: "long", day: "numeric", month: "long" }) : ""} ${activeSlot}`;

  const downloadIcs = () => {
    if (!dayDate) return;
    const [h, m] = activeSlot.split(":").map(Number);
    const start = `${activeDay.replace(/-/g, "")}T${pad(h)}${pad(m)}00`;
    const endMin = h * 60 + m + 45;
    const end = `${activeDay.replace(/-/g, "")}T${pad(Math.floor(endMin / 60))}${pad(endMin % 60)}00`;
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Evay//Test Drive//EN", "X-WR-TIMEZONE:Asia/Riyadh", "BEGIN:VEVENT",
      `UID:${ticket?.id}@evay`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART:${start}`, `DTEND:${end}`, `SUMMARY:Evay test drive — ${car.brand} ${car.model}`,
      `LOCATION:${C.contactInfo.address.en}`, "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `evay-test-drive-${ticket?.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const mailto = () => {
    const body = `${t(T.pass)} ${ticket?.id}\n${summary()}\n${name} · ${phone}`;
    return `mailto:${C.contactInfo.email}?subject=${encodeURIComponent(`${t(EYEBROW)} — ${car.brand} ${car.model}`)}&body=${encodeURIComponent(body)}`;
  };

  const bars = useMemo(() => Array.from({ length: 34 }, (_, i) => 1 + (hash(`${ticket?.id}-${i}`) % 4)), [ticket?.id]);
  const label = "text-[0.78rem] text-dim";
  const field = "mt-2 h-12 w-full rounded-xl border border-line bg-ink px-4 text-fog outline-none transition-colors placeholder:text-dim focus:border-volt";

  return (
    <section className="relative overflow-hidden bg-ink py-16 lg:py-24" aria-labelledby="drive-title">
      <div className="glow pointer-events-none absolute -start-24 top-10 size-[30rem]" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-[1100px] px-4 sm:px-6 lg:px-10">
        <Reveal><p className="eyebrow text-volt">{t(EYEBROW)}</p></Reveal>
        <KineticHeading id="drive-title" text={TITLE} className="display h-section mt-4 text-fog" />

        <Reveal delay={0.1}>
          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            {!ticket ? (
              <form onSubmit={submit} noValidate className="rounded-[28px] hairline bg-ink-2 p-5 sm:p-8 lg:col-span-12">
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="min-w-0">
                    <label htmlFor="td-car" className={label}>{t(T.car)}</label>
                    <select id="td-car" value={carSlug} onChange={(e) => setCarSlug(e.target.value)} className={`${field} max-w-full`} dir="ltr">
                      {VEHICLES.map((v) => <option key={v.slug} value={v.slug}>{v.brand} {v.model}</option>)}
                    </select>
                    <div className="relative mt-4 aspect-[16/9] overflow-hidden rounded-2xl">
                      <Image key={car.slug} src={car.image} alt={t(car.alt)} fill sizes="(min-width: 1024px) 40vw, 100vw" quality={60} className="menu-panel object-cover" />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <p className="absolute bottom-3 start-4 font-display text-lg font-semibold text-white" dir="ltr">{car.brand} {car.model}</p>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className={label}>{t(T.day)} · <span className="text-mist">{t(T.hours)}</span></p>
                    <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={t(T.day)}>
                      {days.length === 0 && <span className="h-[4.2rem]" />}
                      {days.map((d) => {
                        const k = keyOf(d);
                        const on = k === activeDay;
                        return (
                          <button key={k} type="button" onClick={() => { setDayKey(k); setSlot(""); }} aria-pressed={on} className={`flex h-[4.4rem] w-[4rem] shrink-0 flex-col items-center justify-center rounded-2xl border transition-all duration-300 ${on ? "border-transparent bg-volt text-on-volt" : "border-line text-mist hover:border-volt hover:text-fog"}`}>
                            <span className="text-[0.68rem] uppercase opacity-80">{fmt(d, { weekday: "short" })}</span>
                            <span className="numeral font-display text-xl font-bold leading-tight">{d.getDate()}</span>
                          </button>
                        );
                      })}
                    </div>

                    <p className={`${label} mt-5`}>{t(T.time)}</p>
                    <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label={t(T.time)}>
                      {SLOTS.map((s) => {
                        const busy = isBooked(activeDay, s);
                        const on = s === activeSlot;
                        return (
                          <button key={s} type="button" disabled={busy} onClick={() => setSlot(s)} aria-pressed={on} className={`numeral h-11 rounded-full border text-[0.88rem] font-medium transition-all duration-300 ${busy ? "cursor-not-allowed border-line text-dim line-through opacity-50" : on ? "border-transparent bg-volt text-on-volt" : "border-line text-mist hover:border-volt hover:text-fog"}`} title={busy ? t(T.booked) : undefined}>
                            {s}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="td-name" className={label}>{t(T.name)}</label>
                        <input id="td-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={field} />
                      </div>
                      <div>
                        <label htmlFor="td-phone" className={label}>{t(T.phone)}</label>
                        <input id="td-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" className={field} dir="ltr" placeholder="+966 5x xxx xxxx" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                  <p className={`text-[0.82rem] ${err ? "text-ember" : "text-dim"}`} role={err ? "alert" : undefined}>{err ? t(T.need) : t(T.note)}</p>
                  <button type="submit" className="shine group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-full bg-volt px-7 text-[0.9rem] font-semibold text-on-volt transition-transform duration-300 hover:scale-[1.03]">
                    {t(T.confirm)}
                  </button>
                </div>
              </form>
            ) : (
              <div className="lg:col-span-12">
                <div className="mx-auto max-w-3xl">
                  <article className="ticket-drop relative overflow-hidden rounded-[28px] bg-[#0b100d] text-white shadow-[0_40px_90px_-40px_rgba(0,0,0,0.6)] sm:grid sm:grid-cols-[1fr_auto]" aria-label={t(T.pass)}>
                    <div className="relative p-6 sm:p-8">
                      <div className="absolute inset-0 opacity-40">
                        <Image src={car.image} alt="" fill sizes="600px" quality={50} className="object-cover" />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-r from-[#0b100d] via-[#0b100d]/85 to-[#0b100d]/60 rtl:bg-gradient-to-l" />
                      <div className="relative">
                        <div className="flex items-center gap-2.5">
                          <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#27c91a" /><path d="M9 10h14M9 16h10M9 22h14" stroke="#0b100d" strokeWidth="2.6" strokeLinecap="round" /></svg>
                          <span className="keep-tracking font-display text-sm font-bold tracking-[0.3em]">EVAY</span>
                          <span className="ms-auto text-[0.7rem] uppercase tracking-[0.2em] text-white/60">{t(T.pass)}</span>
                        </div>
                        <p className="mt-6 font-display text-[clamp(1.8rem,5vw,2.8rem)] font-bold leading-tight" dir="ltr">{car.brand} {car.model}</p>
                        <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                          <div><dt className="text-[0.65rem] uppercase tracking-wider text-white/50">{t(T.day)}</dt><dd className="mt-1 font-display text-base font-semibold">{dayDate ? fmt(dayDate, { weekday: "long", day: "numeric", month: "short" }) : ""}</dd></div>
                          <div><dt className="text-[0.65rem] uppercase tracking-wider text-white/50">{t(T.time)}</dt><dd className="numeral mt-1 font-display text-base font-semibold" dir="ltr">{activeSlot}</dd></div>
                          <div className="col-span-2 sm:col-span-1"><dt className="text-[0.65rem] uppercase tracking-wider text-white/50">{t(T.name)}</dt><dd className="mt-1 font-display text-base font-semibold">{name}</dd></div>
                        </dl>
                      </div>
                    </div>

                    {/* perforation */}
                    <div className="ticket-perf relative flex items-center gap-4 bg-[#27c91a] p-5 text-[#0b100d] sm:flex-col sm:justify-center sm:px-7">
                      <div>
                        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] opacity-70">ID</p>
                        <p className="numeral font-display text-2xl font-bold" dir="ltr">{ticket.id}</p>
                      </div>
                      <div className="ms-auto flex h-14 items-stretch gap-[2px] sm:ms-0 sm:h-20" aria-hidden="true" dir="ltr">
                        {bars.map((w, i) => <span key={i} className="bg-[#0b100d]" style={{ width: `${w}px` }} />)}
                      </div>
                    </div>
                  </article>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={downloadIcs} className="inline-flex h-11 items-center gap-2 rounded-full bg-volt px-5 text-[0.84rem] font-semibold text-on-volt transition-transform duration-300 hover:scale-[1.03]">
                      <CalendarPlus className="size-4" />{t(T.cal)}
                    </button>
                    <a href={mailto()} className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-[0.84rem] font-medium text-fog transition-colors hover:border-volt hover:text-volt">
                      <Mail className="size-4" />{t(T.mail)}
                    </a>
                    <button type="button" onClick={() => setTicket(null)} className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-[0.84rem] font-medium text-mist transition-colors hover:text-fog">
                      <Pencil className="size-4" />{t(T.edit)}
                    </button>
                  </div>
                  <p className="mt-4 text-[0.76rem] text-dim">{t(T.note)}</p>
                </div>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
