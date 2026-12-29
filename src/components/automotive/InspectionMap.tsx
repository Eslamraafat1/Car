"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import type { BiStr } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import KineticHeading from "@/components/ui/KineticHeading";
import Reveal from "@/components/ui/Reveal";

const EYEBROW: BiStr = { ar: "فحص الـ ٣٠٠ نقطة", en: "The 300-point inspection" };
const TITLE: BiStr = { ar: "لا نترك شيئًا للصدفة.", en: "NOTHING LEFT TO CHANCE." };
const RUN: BiStr = { ar: "شغّل الفحص الكامل", en: "Run the full inspection" };
const AGAIN: BiStr = { ar: "أعد الفحص", en: "Run again" };
const POINTS: BiStr = { ar: "نقطة", en: "points" };
const HINT: BiStr = { ar: "اضغط على أي نقطة في السيارة لترى ما نفحصه.", en: "Tap any point on the car to see what we check." };

interface Zone {
  key: string;
  /** position inside the 420×150 drawing */
  x: number;
  y: number;
  points: number;
  title: BiStr;
  checks: BiStr[];
}

const ZONES: Zone[] = [
  { key: "engine", x: 338, y: 66, points: 60, title: { ar: "المحرك وناقل الحركة", en: "Engine & gearbox" }, checks: [{ ar: "ضغط الاسطوانات وتسريب الزيوت", en: "Compression and oil leaks" }, { ar: "تغيير الغيارات تحت الحمل", en: "Shift quality under load" }, { ar: "قراءة أعطال الكمبيوتر", en: "Computer fault readout" }] },
  { key: "brakes", x: 316, y: 100, points: 45, title: { ar: "الفرامل والتعليق", en: "Brakes & suspension" }, checks: [{ ar: "سُمك الأقراص والتيل", en: "Disc and pad thickness" }, { ar: "الممتصات والمحاور", en: "Dampers and arms" }, { ar: "التوجيه والمحاذاة", en: "Steering and alignment" }] },
  { key: "tyres", x: 108, y: 100, points: 35, title: { ar: "الإطارات والجنوط", en: "Tyres & wheels" }, checks: [{ ar: "عمق الدرجة وتاريخ الصنع", en: "Tread depth and build date" }, { ar: "اتزان الجنوط", en: "Wheel balance" }, { ar: "تآكل الحواف", en: "Edge wear" }] },
  { key: "cabin", x: 192, y: 54, points: 55, title: { ar: "المقصورة والراحة", en: "Cabin & comfort" }, checks: [{ ar: "المقاعد والأحزمة والوسائد", en: "Seats, belts and airbags" }, { ar: "التكييف والتدفئة", en: "Climate control" }, { ar: "الحالة العامة للمواد", en: "Condition of materials" }] },
  { key: "electronics", x: 252, y: 58, points: 50, title: { ar: "الإلكترونيات", en: "Electronics" }, checks: [{ ar: "الشاشات وأنظمة المساعدة", en: "Screens and driver assists" }, { ar: "الإضاءة والحساسات", en: "Lighting and sensors" }, { ar: "الشحن والبطارية", en: "Charging and battery" }] },
  { key: "body", x: 200, y: 82, points: 35, title: { ar: "الهيكل والدهان", en: "Body & paint" }, checks: [{ ar: "سُمك الطلاء وإعادة الرش", en: "Paint thickness and respray" }, { ar: "المحاذاة بين الألواح", en: "Panel gaps" }, { ar: "الصدأ وآثار الحوادث", en: "Rust and accident traces" }] },
  { key: "under", x: 214, y: 112, points: 20, title: { ar: "الهيكل السفلي", en: "Underbody" }, checks: [{ ar: "الشاسيه والتسريبات", en: "Chassis and leaks" }, { ar: "العادم", en: "Exhaust" }, { ar: "الحماية من الصدأ", en: "Rust protection" }] },
];
const TOTAL = ZONES.reduce((n, z) => n + z.points, 0); // 300

const BODY =
  "M30 98 L28 84 C28 77 35 73 46 71 L100 65 C128 56 158 47 188 43 C214 40 244 41 268 49 L304 66 L366 74 C386 77 402 82 406 91 L406 98 L343 98 A27 27 0 0 0 289 98 L137 98 A27 27 0 0 0 83 98 Z";

/**
 * About — the inspection as an interactive blueprint. Tap a point on the line
 * drawing to see what is checked there, or run the full scan: a sweep crosses
 * the car, each zone lights up in turn and the counter climbs to 300.
 */
export default function InspectionMap() {
  const { t } = useLang();
  const [active, setActive] = useState(0);
  const [scan, setScan] = useState<"idle" | "running" | "done">("idle");
  const [lit, setLit] = useState<number>(-1);
  const [count, setCount] = useState(0);
  const timers = useRef<number[]>([]);
  const raf = useRef(0);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    cancelAnimationFrame(raf.current);
  }, []);

  const run = () => {
    timers.current.forEach(clearTimeout);
    cancelAnimationFrame(raf.current);
    setScan("running");
    setLit(-1);
    setCount(0);
    const DUR = 3600;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / DUR);
      setCount(Math.round(p * TOTAL));
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else setScan("done");
    };
    raf.current = requestAnimationFrame(tick);
    // light zones as the sweep passes their x position (car drawn left→right, sweep follows reading direction of the drawing)
    const sorted = [...ZONES].map((z, i) => ({ x: z.x, i })).sort((a, b) => a.x - b.x);
    sorted.forEach(({ x, i }) => {
      timers.current.push(window.setTimeout(() => { setLit(i); setActive(i); }, (x / 420) * DUR * 0.92));
    });
  };

  const zone = ZONES[active];
  const sweepX = scan === "running" ? "100%" : scan === "done" ? "100%" : "0%";

  return (
    <section className="relative overflow-hidden bg-ink-2 py-20 lg:py-28" aria-labelledby="inspect-title">
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <Reveal><p className="eyebrow text-volt">{t(EYEBROW)}</p></Reveal>
        <KineticHeading id="inspect-title" text={TITLE} className="display h-section mt-4 max-w-3xl text-fog" />

        <div className="mt-10 grid gap-4 lg:grid-cols-12 lg:gap-6">
          {/* blueprint */}
          <Reveal className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-[28px] hairline bg-ink p-4 sm:p-8">
              <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(var(--c-fog)_1px,transparent_1px),linear-gradient(90deg,var(--c-fog)_1px,transparent_1px)] [background-size:28px_28px]" aria-hidden="true" />
              <div className="relative mx-auto aspect-[420/150] w-full max-w-[44rem]" dir="ltr">
                <svg viewBox="0 0 420 150" fill="none" className="absolute inset-0 size-full overflow-visible text-fog" aria-hidden="true">
                  <path d="M0 124 L420 124" stroke="currentColor" strokeOpacity="0.2" />
                  <path d={BODY} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M124 64 C146 52 176 47 200 47 C220 47 238 54 254 63 Z" stroke="currentColor" strokeOpacity="0.7" strokeLinejoin="round" />
                  <path d="M58 73 L362 78" stroke="currentColor" strokeOpacity="0.4" />
                  <path d="M388 80 L404 86" stroke="currentColor" strokeWidth="1.4" />
                  {[110, 316].map((cx) => (
                    <g key={cx}>
                      <circle cx={cx} cy="98" r="24" stroke="currentColor" strokeWidth="1.4" />
                      <circle cx={cx} cy="98" r="14" stroke="currentColor" strokeOpacity="0.55" />
                      <circle cx={cx} cy="98" r="2.4" fill="var(--c-volt)" />
                    </g>
                  ))}
                  {/* the active zone's ring */}
                  <circle cx={zone.x} cy={zone.y} r="15" stroke="var(--c-volt)" strokeWidth="1.6" style={{ transition: "cx .5s cubic-bezier(.2,.8,.1,1), cy .5s cubic-bezier(.2,.8,.1,1)" }} />
                </svg>

                {/* scan sweep */}
                <span
                  className="pointer-events-none absolute inset-y-[-4%] w-px bg-volt shadow-[0_0_24px_6px_var(--c-volt)]"
                  style={{ left: scan === "idle" ? "-2%" : sweepX, opacity: scan === "running" ? 1 : 0, transition: scan === "running" ? "left 3.3s cubic-bezier(.45,0,.55,1), opacity .2s" : "opacity .4s" }}
                  aria-hidden="true"
                />

                {ZONES.map((z, i) => {
                  const on = i === active;
                  const done = scan !== "idle" && (scan === "done" || i <= lit);
                  return (
                    <button
                      key={z.key}
                      type="button"
                      onClick={() => setActive(i)}
                      aria-label={`${t(z.title)} — ${z.points} ${t(POINTS)}`}
                      aria-pressed={on}
                      className="group absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
                      style={{ left: `${(z.x / 420) * 100}%`, top: `${(z.y / 150) * 100}%` }}
                    >
                      <span className={`grid size-5 place-items-center rounded-full border-2 text-[0.6rem] font-bold transition-all duration-300 sm:size-6 ${on ? "scale-125 border-volt bg-volt text-on-volt" : done ? "border-volt bg-volt/20 text-volt" : "border-fog/40 bg-ink text-fog group-hover:border-volt group-hover:text-volt"}`}>
                        {i + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="relative mt-4 text-center text-[0.78rem] text-dim">{t(HINT)}</p>
            </div>
          </Reveal>

          {/* panel */}
          <Reveal delay={0.1} className="lg:col-span-5">
            <div className="flex h-full flex-col rounded-[28px] hairline bg-ink p-6 sm:p-8">
              <div className="flex items-end justify-between gap-4 border-b border-line pb-5">
                <div>
                  <p className="text-[0.72rem] text-dim">{t({ ar: "إجمالي النقاط المفحوصة", en: "Points checked" })}</p>
                  <p className="numeral mt-1 font-display text-[clamp(3rem,8vw,4.6rem)] font-bold leading-none text-fog" dir="ltr">
                    {scan === "idle" ? TOTAL : count}<span className="text-volt">{scan === "idle" ? "+" : ""}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={run}
                  disabled={scan === "running"}
                  className="shine group relative inline-flex h-11 shrink-0 items-center gap-2 overflow-hidden rounded-full bg-volt px-5 text-[0.82rem] font-semibold text-on-volt transition-transform duration-300 hover:scale-[1.04] disabled:opacity-60"
                >
                  {scan === "done" ? <RotateCcw className="size-4" /> : <Play className="size-4" fill="currentColor" />}
                  {t(scan === "done" ? AGAIN : RUN)}
                </button>
              </div>

              <div className="mt-6 flex-1" aria-live="polite">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 place-items-center rounded-full bg-volt text-[0.78rem] font-bold text-on-volt">{active + 1}</span>
                  <h3 className="font-display text-xl font-semibold text-fog">{t(zone.title)}</h3>
                </div>
                <p className="numeral mt-3 text-[0.82rem] text-mist" dir="ltr">{zone.points} {t(POINTS)} · {Math.round((zone.points / TOTAL) * 100)}%</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className="h-full origin-left rounded-full bg-volt rtl:origin-right" style={{ transform: `scaleX(${zone.points / 60})`, transition: "transform .6s cubic-bezier(.2,.8,.1,1)" }} />
                </div>
                <ul className="mt-5 space-y-3">
                  {zone.checks.map((c) => (
                    <li key={c.en} className="flex items-start gap-3 text-[0.92rem] leading-relaxed text-mist">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-volt" aria-hidden="true" />
                      {t(c)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
