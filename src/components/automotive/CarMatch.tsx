"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Compass, Flag, Gauge, Leaf, Mountain, RotateCcw, Sofa, Sparkles, Users, Wallet, type LucideIcon } from "lucide-react";
import type { BiStr } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { CATEGORY_LABELS, VEHICLES, type Category, type Vehicle } from "@/lib/vehicles";
import { perfOf, priceNumber } from "@/lib/vehicle-extra";
import KineticHeading from "@/components/ui/KineticHeading";
import Reveal from "@/components/ui/Reveal";

type Opt<K extends string> = { key: K; icon: LucideIcon; label: BiStr; hint: BiStr };

const USE: Opt<"city" | "family" | "weekend" | "tour">[] = [
  { key: "city", icon: Building2, label: { ar: "تنقل يومي في المدينة", en: "Daily city driving" }, hint: { ar: "مرونة وسهولة ركن", en: "Easy and agile" } },
  { key: "family", icon: Users, label: { ar: "للعائلة والرحلات", en: "Family & trips" }, hint: { ar: "مساحة وأمان", en: "Space and safety" } },
  { key: "weekend", icon: Flag, label: { ar: "متعة نهاية الأسبوع", en: "Weekend thrills" }, hint: { ar: "أداء وإحساس", en: "Performance and feel" } },
  { key: "tour", icon: Compass, label: { ar: "رحلات طويلة بفخامة", en: "Long-distance luxury" }, hint: { ar: "راحة وهدوء", en: "Comfort and calm" } },
];
const PRIORITY: Opt<"performance" | "comfort" | "efficiency" | "presence">[] = [
  { key: "performance", icon: Gauge, label: { ar: "الأداء", en: "Performance" }, hint: { ar: "قوة وتسارع", en: "Power and pace" } },
  { key: "comfort", icon: Sofa, label: { ar: "الراحة", en: "Comfort" }, hint: { ar: "مقصورة فاخرة", en: "A refined cabin" } },
  { key: "efficiency", icon: Leaf, label: { ar: "الكفاءة", en: "Efficiency" }, hint: { ar: "كهربائية أو هجينة", en: "Electric or hybrid" } },
  { key: "presence", icon: Sparkles, label: { ar: "الحضور", en: "Presence" }, hint: { ar: "تصميم يلفت النظر", en: "Design that turns heads" } },
];
const BUDGET: Opt<"b1" | "b2" | "b3" | "b4">[] = [
  { key: "b1", icon: Wallet, label: { ar: "حتى ١٠٠ ألف $", en: "Up to $100K" }, hint: { ar: "اقتصادية وذكية", en: "Smart value" } },
  { key: "b2", icon: Wallet, label: { ar: "١٠٠ – ٢٥٠ ألف $", en: "$100K – $250K" }, hint: { ar: "الفئة المتوسطة العليا", en: "The sweet spot" } },
  { key: "b3", icon: Mountain, label: { ar: "٢٥٠ – ٥٠٠ ألف $", en: "$250K – $500K" }, hint: { ar: "فئة السوبر", en: "Super-car territory" } },
  { key: "b4", icon: Sparkles, label: { ar: "بلا سقف", en: "No limit" }, hint: { ar: "الأفضل فقط", en: "Only the finest" } },
];
const CAP: Record<string, number> = { b1: 100_000, b2: 250_000, b3: 500_000, b4: Infinity };

const USE_FIT: Record<string, Record<Category, number>> = {
  city: { electric: 1, luxury: 0.6, suv: 0.4, sports: 0.2 },
  family: { suv: 1, luxury: 0.7, electric: 0.7, sports: 0.1 },
  weekend: { sports: 1, luxury: 0.35, electric: 0.4, suv: 0.2 },
  tour: { luxury: 1, suv: 0.7, electric: 0.5, sports: 0.4 },
};
const PRIORITY_FIT = (v: Vehicle, key: string) => {
  const perf = perfOf(v);
  if (key === "performance") return Math.min(1, perf.hp / 800) * 0.6 + Math.min(1, 1 - (perf.accel - 1.9) / 5) * 0.4;
  if (key === "comfort") return ({ luxury: 1, suv: 0.8, electric: 0.7, sports: 0.3 } as Record<Category, number>)[v.category];
  if (key === "efficiency") return v.category === "electric" ? 1 : v.slug === "bmw-i8" ? 0.7 : 0.1;
  return ({ suv: 1, sports: 0.85, luxury: 0.6, electric: 0.45 } as Record<Category, number>)[v.category];
};
const BUDGET_FIT = (v: Vehicle, key: string) => {
  const cap = CAP[key];
  const p = priceNumber(v);
  if (p <= cap) return 1;
  return Math.max(0, 1 - (p - cap) / cap);
};

const Q: { title: BiStr; opts: Opt<string>[] }[] = [
  { title: { ar: "كيف ستستخدم سيارتك؟", en: "How will you use it?" }, opts: USE },
  { title: { ar: "ما الأهم بالنسبة لك؟", en: "What matters most?" }, opts: PRIORITY },
  { title: { ar: "ما ميزانيتك التقريبية؟", en: "What is your budget?" }, opts: BUDGET },
];

const EYEBROW: BiStr = { ar: "مساعد الاختيار", en: "Find your match" };
const TITLE: BiStr = { ar: "ثلاثة أسئلة… وسيارتك.", en: "THREE QUESTIONS. YOUR CAR." };
const STEP: BiStr = { ar: "السؤال", en: "Question" };
const RESULT: BiStr = { ar: "أنسب ثلاث سيارات لك", en: "Your three best matches" };
const MATCH: BiStr = { ar: "نسبة التوافق", en: "Match" };
const AGAIN: BiStr = { ar: "ابدأ من جديد", en: "Start over" };
const BACK: BiStr = { ar: "رجوع", en: "Back" };
const VIEW: BiStr = { ar: "عرض السيارة", en: "View car" };
const NOTE: BiStr = { ar: "اقتراحات توضيحية بحسب بيانات العرض.", en: "Illustrative suggestions based on the listing data." };

/** Home — a three-question car finder that ranks the collection and shows animated match scores. */
export default function CarMatch() {
  const { t, lang } = useLang();
  const [answers, setAnswers] = useState<string[]>([]);
  const step = answers.length;
  const done = step === Q.length;
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;

  const results = useMemo(() => {
    if (answers.length < Q.length) return [];
    const [use, pri, bud] = answers;
    return VEHICLES.map((v) => {
      const score = USE_FIT[use][v.category] * 0.4 + PRIORITY_FIT(v, pri) * 0.3 + BUDGET_FIT(v, bud) * 0.3;
      return { v, pct: Math.round(Math.min(0.99, score) * 100) };
    })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 3);
  }, [answers]);

  return (
    <section className="relative overflow-hidden bg-ink py-20 lg:py-28" aria-labelledby="match-title">
      <div className="glow pointer-events-none absolute -end-24 top-10 size-[34rem]" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-[1100px] px-4 sm:px-6 lg:px-10">
        <Reveal><p className="eyebrow text-volt">{t(EYEBROW)}</p></Reveal>
        <KineticHeading id="match-title" text={TITLE} className="display h-section mt-4 max-w-3xl text-fog" />

        <Reveal delay={0.1}>
          <div className="mt-10 overflow-hidden rounded-[30px] hairline bg-ink-2 p-5 sm:p-9" aria-live="polite">
            {!done ? (
              <div key={step} className="menu-item">
                <div className="flex items-center justify-between gap-4">
                  <p className="numeral text-[0.78rem] text-mist">{t(STEP)} {step + 1} / {Q.length}</p>
                  <div className="flex gap-1.5" aria-hidden="true">
                    {Q.map((_, i) => <span key={i} className={`h-1 rounded-full transition-all duration-500 ${i <= step ? "w-9 bg-volt" : "w-5 bg-line"}`} />)}
                  </div>
                </div>
                <h3 className="display mt-5 text-[clamp(1.5rem,3.6vw,2.4rem)] text-fog">{t(Q[step].title)}</h3>
                <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                  {Q[step].opts.map((o) => {
                    const Icon = o.icon;
                    return (
                      <li key={o.key}>
                        <button
                          type="button"
                          onClick={() => setAnswers((a) => [...a, o.key])}
                          className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-ink p-4 text-start transition-all duration-300 hover:-translate-y-0.5 hover:border-volt hover:shadow-[0_18px_40px_-26px_var(--c-volt)] sm:p-5"
                        >
                          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-volt/12 text-volt transition-all duration-300 group-hover:rotate-[-6deg] group-hover:scale-110 group-hover:bg-volt group-hover:text-on-volt">
                            <Icon className="size-5" strokeWidth={1.7} />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-display text-[1rem] font-semibold text-fog">{t(o.label)}</span>
                            <span className="mt-0.5 block text-[0.8rem] text-mist">{t(o.hint)}</span>
                          </span>
                          <Arrow className="ms-auto size-4 shrink-0 text-dim transition-transform duration-300 group-hover:translate-x-1 group-hover:text-volt rtl:group-hover:-translate-x-1" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {step > 0 && (
                  <button type="button" onClick={() => setAnswers((a) => a.slice(0, -1))} className="mt-6 text-[0.82rem] font-medium text-mist underline-offset-4 transition-colors hover:text-fog hover:underline">
                    ← {t(BACK)}
                  </button>
                )}
              </div>
            ) : (
              <div className="menu-item">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="display text-[clamp(1.4rem,3.4vw,2.2rem)] text-fog">{t(RESULT)}</h3>
                  <button type="button" onClick={() => setAnswers([])} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[0.8rem] font-medium text-fog transition-colors hover:border-volt hover:text-volt">
                    <RotateCcw className="size-3.5" />
                    {t(AGAIN)}
                  </button>
                </div>
                <ol className="mt-7 grid gap-4 lg:grid-cols-3">
                  {results.map(({ v, pct }, i) => (
                    <li key={v.slug} className="menu-item" style={{ animationDelay: `${0.1 + i * 0.12}s` }}>
                      <Link href={`/cars/${v.slug}`} className="group relative block overflow-hidden rounded-[22px] border border-line bg-ink transition-all duration-500 hover:-translate-y-1.5 hover:border-volt">
                        <div className="relative aspect-[4/3] overflow-hidden">
                          <Image src={v.image} alt={t(v.alt)} fill sizes="(min-width: 1024px) 30vw, 100vw" quality={65} className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-110" />
                          <span className="numeral absolute start-3 top-3 grid size-9 place-items-center rounded-full bg-black/60 font-display text-sm font-bold text-white">{i + 1}</span>
                          <span className="absolute end-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[0.68rem] text-white/90">{t(CATEGORY_LABELS[v.category])}</span>
                        </div>
                        <div className="p-5">
                          <p className="eyebrow" style={{ color: v.accent }} dir="ltr">{v.brand}</p>
                          <p className="mt-1 font-display text-lg font-semibold text-fog" dir="ltr">{v.model}</p>
                          <div className="mt-4 flex items-baseline justify-between text-[0.78rem]">
                            <span className="text-mist">{t(MATCH)}</span>
                            <span className="numeral font-display text-xl font-bold text-volt" dir="ltr">{pct}%</span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                            <div className="match-bar h-full origin-left rounded-full bg-volt rtl:origin-right" style={{ ["--w" as string]: pct / 100, animationDelay: `${0.35 + i * 0.12}s` }} />
                          </div>
                          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[0.8rem]">
                            <span className="numeral font-semibold text-fog" dir="ltr">{v.price}</span>
                            <span className="inline-flex items-center gap-1 font-medium text-volt">{t(VIEW)}<Arrow className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" /></span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ol>
                <p className="mt-6 text-[0.72rem] text-dim">{t(NOTE)}</p>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
