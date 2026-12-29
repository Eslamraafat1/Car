"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { C, type BiStr } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { specValue, type Vehicle } from "@/lib/vehicles";
import { perfOf, priceNumber } from "@/lib/vehicle-extra";

const TITLE: BiStr = { ar: "قارن بين السيارات", en: "Compare cars" };
const CLOSE: BiStr = { ar: "إغلاق", en: "Close" };
const VIEW: BiStr = { ar: "عرض السيارة", en: "View car" };
const BEST: BiStr = { ar: "الأفضل", en: "Best" };

interface Row {
  key: string;
  label: BiStr;
  /** numeric value used to find the best car (higher or lower wins) */
  num?: (v: Vehicle) => number;
  best?: "max" | "min";
  show: (v: Vehicle, lang: "ar" | "en") => string;
}

const specOf = (v: Vehicle, label: string) => v.specs.find((s) => s.label.en === label)?.value ?? "—";

const ROWS: Row[] = [
  { key: "price", label: { ar: "السعر", en: "Price" }, num: priceNumber, best: "min", show: (v) => v.price },
  { key: "year", label: { ar: "الموديل", en: "Year" }, num: (v) => v.year, best: "max", show: (v) => String(v.year) },
  { key: "hp", label: C.carPage.hp, num: (v) => perfOf(v).hp, best: "max", show: (v) => `${perfOf(v).hp}` },
  { key: "accel", label: C.carPage.accel, num: (v) => perfOf(v).accel, best: "min", show: (v) => `${perfOf(v).accel.toFixed(1)}s` },
  { key: "top", label: C.carPage.top, num: (v) => perfOf(v).top, best: "max", show: (v) => `${perfOf(v).top}` },
  { key: "cat", label: { ar: "الفئة", en: "Category" }, show: (v, l) => specValue(specOf(v, "Category"), l) },
  { key: "drive", label: { ar: "الدفع / المحرك", en: "Drivetrain / engine" }, show: (v, l) => specValue(specOf(v, v.specs.some((s) => s.label.en === "Engine") ? "Engine" : "Drivetrain"), l) },
];

/** Explore — side-by-side comparison of up to three cars; the best value in each row is highlighted. */
export default function CompareDrawer({ cars, onClose, onRemove }: { cars: Vehicle[]; onClose: () => void; onRemove: (slug: string) => void }) {
  const { t, lang } = useLang();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const cols = cars.length;

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={t(TITLE)}>
      <button type="button" aria-label={t(CLOSE)} onClick={onClose} className="absolute inset-0 cursor-default bg-black/60 menu-panel" />
      <div ref={panelRef} tabIndex={-1} className="menu-item relative flex max-h-[92svh] w-full max-w-[64rem] flex-col overflow-hidden rounded-t-[28px] bg-ink-2 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.7)] outline-none sm:rounded-[28px]">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-8">
          <h2 className="font-display text-lg font-semibold text-fog sm:text-xl">{t(TITLE)}</h2>
          <button type="button" onClick={onClose} aria-label={t(CLOSE)} className="inline-flex size-10 items-center justify-center rounded-full border border-line text-fog transition-colors hover:border-volt hover:text-volt">
            <X className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-3 pb-6 sm:px-8">
          <div className="grid gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {cars.map((v) => (
              <div key={v.slug} className="relative pt-4">
                <button type="button" onClick={() => onRemove(v.slug)} aria-label={`${lang === "ar" ? "إزالة" : "Remove"} ${v.model}`} className="absolute end-1 top-6 z-10 inline-flex size-7 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black">
                  <X className="size-3.5" />
                </button>
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                  <Image src={v.image} alt="" fill sizes="(min-width: 640px) 20rem, 33vw" quality={60} className="object-cover" />
                </div>
                <p className="eyebrow mt-3 truncate" style={{ color: v.accent }} dir="ltr">{v.brand}</p>
                <p className="mt-0.5 font-display text-[0.95rem] font-semibold leading-tight text-fog sm:text-lg" dir="ltr">{v.model}</p>
              </div>
            ))}
          </div>

          <dl className="mt-5">
            {ROWS.map((row) => {
              const nums = row.num ? cars.map(row.num) : [];
              const bestVal = nums.length > 1 ? (row.best === "min" ? Math.min(...nums) : Math.max(...nums)) : null;
              const unique = new Set(nums).size > 1;
              return (
                <div key={row.key} className="border-t border-line py-3">
                  <dt className="text-[0.7rem] uppercase tracking-wider text-dim">{t(row.label)}</dt>
                  <dd className="mt-1.5 grid gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                    {cars.map((v, i) => {
                      const isBest = bestVal !== null && unique && nums[i] === bestVal;
                      return (
                        <span key={v.slug} className={`numeral break-words rounded-xl px-2.5 py-2 font-display text-[0.86rem] font-semibold sm:text-[0.98rem] ${isBest ? "bg-volt text-on-volt" : "bg-ink text-fog"}`} dir="ltr">
                          {row.show(v, lang)}
                          {isBest && <span className="ms-1.5 text-[0.62rem] font-medium uppercase opacity-80">{t(BEST)}</span>}
                        </span>
                      );
                    })}
                  </dd>
                </div>
              );
            })}
          </dl>

          <div className="mt-4 grid gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {cars.map((v) => (
              <Link key={v.slug} href={`/cars/${v.slug}`} className="inline-flex h-11 items-center justify-center rounded-full border border-line px-3 text-[0.8rem] font-medium text-fog transition-colors hover:border-volt hover:text-volt">
                {t(VIEW)}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
