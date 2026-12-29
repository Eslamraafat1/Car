"use client";

import { useMemo } from "react";
import { useLang } from "@/lib/i18n";
import type { Vehicle } from "@/lib/vehicles";
import { priceNumber } from "@/lib/vehicle-extra";

const BUCKETS = 22;

export const fmtPrice = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M` : `$${Math.round(n / 1000)}K`);

/** Maps a 0–100 slider position onto the price scale (logarithmic, so cheap and rare cars both get room). */
export function priceAt(pos: number, min: number, max: number) {
  return Math.exp(Math.log(min) + ((Math.log(max) - Math.log(min)) * pos) / 100);
}

/** Explore — a price histogram with a two-handle slider; bars inside the chosen range light up. */
export default function PriceRange({ vehicles, value, onChange }: { vehicles: Vehicle[]; value: [number, number]; onChange: (v: [number, number]) => void }) {
  const { lang } = useLang();
  const prices = useMemo(() => vehicles.map(priceNumber).filter(Boolean), [vehicles]);
  const min = Math.min(...prices);
  const max = Math.max(...prices);

  const bars = useMemo(() => {
    const counts = Array.from({ length: BUCKETS }, () => 0);
    prices.forEach((p) => {
      const pos = (Math.log(p) - Math.log(min)) / (Math.log(max) - Math.log(min));
      counts[Math.min(BUCKETS - 1, Math.floor(pos * BUCKETS))] += 1;
    });
    const top = Math.max(...counts, 1);
    return counts.map((c) => c / top);
  }, [prices, min, max]);

  const [lo, hi] = value;
  const label = lang === "ar" ? "نطاق السعر" : "Price range";
  const resetLabel = lang === "ar" ? "إعادة ضبط" : "Reset";
  const changed = lo > 0 || hi < 100;

  const thumb =
    "pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent " +
    "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-volt [&::-moz-range-thumb]:bg-ink-2 " +
    "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-volt [&::-webkit-slider-thumb]:bg-ink-2 [&::-webkit-slider-thumb]:shadow-md";

  return (
    <div className="mt-5 rounded-2xl border border-line bg-ink p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[0.78rem] text-mist">{label}</p>
        <p className="numeral font-display text-[0.95rem] font-semibold text-fog" dir="ltr">
          {fmtPrice(priceAt(lo, min, max))} – {fmtPrice(priceAt(hi, min, max))}
        </p>
      </div>

      <div className="relative mt-3 h-20" dir="ltr">
        <div className="absolute inset-x-0 bottom-0 top-0 flex items-end gap-[3px]" aria-hidden="true">
          {bars.map((h, i) => {
            const pos = ((i + 0.5) / BUCKETS) * 100;
            const on = pos >= lo && pos <= hi;
            return <span key={i} className="flex-1 rounded-t-sm transition-colors duration-300" style={{ height: `${Math.max(h * 100, h ? 8 : 3)}%`, background: on ? "var(--c-volt)" : "var(--c-line)" }} />;
          })}
        </div>
      </div>

      <div className="relative mt-1 h-6" dir="ltr">
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-line" />
        <div className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-volt" style={{ left: `${lo}%`, right: `${100 - hi}%` }} />
        {([0, 1] as const).map((k) => (
          <input
            key={k}
            type="range"
            min={0}
            max={100}
            step={1}
            value={value[k]}
            aria-label={`${label} ${k === 0 ? "min" : "max"}`}
            onChange={(e) => {
              const n = Number(e.target.value);
              onChange(k === 0 ? [Math.min(n, hi - 2), hi] : [lo, Math.max(n, lo + 2)]);
            }}
            className={thumb}
          />
        ))}
      </div>

      {changed && (
        <button type="button" onClick={() => onChange([0, 100])} className="mt-3 text-[0.78rem] font-medium text-volt underline-offset-4 hover:underline">
          {resetLabel}
        </button>
      )}
    </div>
  );
}
