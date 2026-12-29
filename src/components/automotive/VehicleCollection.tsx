"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore, type ReactNode, useEffect } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Check, GitCompare, Heart, Search, X } from "lucide-react";
import CompareDrawer from "@/components/automotive/CompareDrawer";
import PriceRange, { priceAt } from "@/components/automotive/PriceRange";
import { FILTER_EVENT } from "@/components/automotive/ExploreCategories";
import { C, type BiStr } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import KineticHeading from "@/components/ui/KineticHeading";
import { CATEGORY_LABELS, VEHICLES, type Category, type Vehicle } from "@/lib/vehicles";
import { priceNumber } from "@/lib/vehicle-extra";

type FilterKey = "all" | Category | "favorites";
type SortKey = "featured" | "priceAsc" | "priceDesc" | "newest";

const SORTS: { key: SortKey; label: BiStr }[] = [
  { key: "featured", label: { ar: "الأبرز", en: "Featured" } },
  { key: "priceAsc", label: { ar: "السعر: الأقل أولًا", en: "Price: low to high" } },
  { key: "priceDesc", label: { ar: "السعر: الأعلى أولًا", en: "Price: high to low" } },
  { key: "newest", label: { ar: "الأحدث", en: "Newest" } },
];
const SEARCH_LABEL: BiStr = { ar: "ابحث عن ماركة أو موديل", en: "Search a brand or model" };
const FAVORITES_KEY = "evay-saved-vehicles";
const EMPTY_FAVORITES: ReadonlySet<string> = new Set();
let favoritesSnapshot: ReadonlySet<string> = EMPTY_FAVORITES;
let favoritesLoaded = false;
const favoritesSubscribers = new Set<() => void>();

function loadFavorites() {
  if (favoritesLoaded || typeof window === "undefined") return;
  favoritesLoaded = true;
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? "[]");
    favoritesSnapshot = new Set(Array.isArray(stored) ? stored.filter((slug): slug is string => typeof slug === "string") : []);
  } catch {
    favoritesSnapshot = EMPTY_FAVORITES;
  }
}

function getFavoritesSnapshot() {
  return favoritesSnapshot;
}

function subscribeToFavorites(notify: () => void) {
  favoritesSubscribers.add(notify);
  loadFavorites();
  const onStorage = (event: StorageEvent) => {
    if (event.key !== FAVORITES_KEY) return;
    try {
      const stored: unknown = JSON.parse(event.newValue ?? "[]");
      favoritesSnapshot = new Set(Array.isArray(stored) ? stored.filter((slug): slug is string => typeof slug === "string") : []);
    } catch {
      favoritesSnapshot = EMPTY_FAVORITES;
    }
    favoritesSubscribers.forEach((subscriber) => subscriber());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    favoritesSubscribers.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

function saveFavorites(next: Set<string>) {
  favoritesLoaded = true;
  favoritesSnapshot = next;
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...next]));
  } catch {
    // Favorites remain available for this page session if storage is blocked.
  }
  favoritesSubscribers.forEach((subscriber) => subscriber());
}

/** Subtle 3D tilt for fine pointers; no-op on touch. Rect is cached on enter
 *  (no layout reads during move) and tracking is instant — a CSS transition
 *  on transform during pointermove would smear/lag the tilt behind the cursor. */
function TiltShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const rectRef = useRef<DOMRect | null>(null);

  const onEnter = () => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const el = ref.current;
    if (!el) return;
    el.style.transition = "none";
    rectRef.current = el.getBoundingClientRect();
  };

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const rect = rectRef.current;
    if (!el || !rect || rect.width === 0) return;
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(950px) rotateX(${(-py * 4.5).toFixed(2)}deg) rotateY(${(px * 5.5).toFixed(2)}deg) translateY(-3px)`;
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform 0.45s cubic-bezier(0.32, 0.72, 0, 1)";
    el.style.transform = "";
    rectRef.current = null;
  };

  return (
    <div
      ref={ref}
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="h-full will-change-transform"
    >
      {children}
    </div>
  );
}

interface VehicleCollectionProps {
  vehicles?: Vehicle[];
  variant?: "showroom" | "related";
  /** Full editorial header (eyebrow + title + body). */
  withHeader?: boolean;
  /** Simple section heading shown above the grid. */
  title?: BiStr;
  /** Category filter pills — hidden on single-category pages. */
  withFilters?: boolean;
  className?: string;
}

export default function VehicleCollection({
  vehicles = VEHICLES,
  withHeader = true,
  title,
  withFilters = true,
  variant = "showroom",
  className = "",
}: VehicleCollectionProps) {
  const { t, lang } = useLang();
  const [filter, setFilter] = useState<FilterKey>("all");
  useEffect(() => {
    const onFilter = (e: Event) => setFilter((e as CustomEvent<FilterKey>).detail);
    window.addEventListener(FILTER_EVENT, onFilter);
    return () => window.removeEventListener(FILTER_EVENT, onFilter);
  }, []);
  const favorites = useSyncExternalStore(subscribeToFavorites, getFavoritesSnapshot, () => EMPTY_FAVORITES);

  const filters = [
    ...(C.collection.filters as unknown as { key: string; ar: string; en: string }[]),
    { key: "favorites", ar: "المفضلة", en: "Saved" },
  ];

  const [query, setQuery] = useState("");
  const [range, setRange] = useState<[number, number]>([0, 100]);
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [sort, setSort] = useState<SortKey>("featured");

  const visible = useMemo(
    () => {
      let list =
        filter === "all"
          ? vehicles
          : filter === "favorites"
            ? vehicles.filter((vehicle) => favorites.has(vehicle.slug))
            : vehicles.filter((vehicle) => vehicle.category === filter);
      const q = query.trim().toLowerCase();
      if (q) list = list.filter((v) => `${v.brand} ${v.model}`.toLowerCase().includes(q));
      if (withFilters && (range[0] > 0 || range[1] < 100)) {
        const prices = vehicles.map(priceNumber);
        const lo = priceAt(range[0], Math.min(...prices), Math.max(...prices)) * 0.999;
        const hi = priceAt(range[1], Math.min(...prices), Math.max(...prices)) * 1.001;
        list = list.filter((v) => priceNumber(v) >= lo && priceNumber(v) <= hi);
      }
      if (sort === "priceAsc") list = [...list].sort((a, b) => priceNumber(a) - priceNumber(b));
      else if (sort === "priceDesc") list = [...list].sort((a, b) => priceNumber(b) - priceNumber(a));
      else if (sort === "newest") list = [...list].sort((a, b) => b.year - a.year);
      return list;
    },
    [vehicles, filter, favorites, query, sort, range, withFilters],
  );

  const toggleCompare = (slug: string) =>
    setCompare((prev) => (prev.includes(slug) ? prev.filter((x) => x !== slug) : prev.length >= 3 ? prev : [...prev, slug]));
  const compared = compare.map((slug) => vehicles.find((v) => v.slug === slug)).filter((v): v is Vehicle => Boolean(v));

  const barOn = withFilters && compared.length > 0 && !compareOpen;
  useEffect(() => {
    document.documentElement.classList.toggle("has-buybar", barOn);
    return () => document.documentElement.classList.remove("has-buybar");
  }, [barOn]);

  const toggleFavorite = (slug: string) => {
    const next = new Set(favoritesSnapshot);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    saveFavorites(next);
  };

  const headingId = withHeader ? "collection-title" : title ? "collection-list-title" : undefined;

  return (
    <MotionConfig reducedMotion="user">
    <section
      id="collection"
      data-collection-variant={variant}
      className={`relative bg-ink-2 py-20 lg:py-32 ${className}`}
      aria-labelledby={headingId}
      aria-label={headingId ? undefined : t(C.collection.eyebrow)}
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
        {withHeader && (
          <div className="grid gap-6 border-b border-line pb-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="eyebrow text-volt">{t(C.collection.eyebrow)}</p>
              <KineticHeading
                id="collection-title"
                text={C.collection.title}
                className="display h-section mt-4 text-fog"
              />
            </div>
            <p className="text-[0.95rem] leading-relaxed text-mist lg:col-span-5">
              {t(C.collection.body)}
            </p>
          </div>
        )}

        {!withHeader && title && (
          <KineticHeading
            id="collection-list-title"
            text={title}
            className="display h-section text-fog"
          />
        )}

        <div className="mt-8 flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-center lg:justify-between">
          {withFilters && (
            <div
              role="group"
              aria-label={t(C.collection.eyebrow)}
              className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
            >
              {filters.map((entry) => {
                const key = entry.key as FilterKey;
                const selected = filter === key;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => setFilter(key)}
                    aria-pressed={selected}
                    className={`relative shrink-0 rounded-full px-4 py-2 text-[0.8rem] font-medium transition-colors duration-300 ${
                      selected ? "text-ink" : "text-mist hover:text-fog"
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="collection-filter-pill"
                        className="absolute inset-0 rounded-full bg-fog"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10">{t(entry)}</span>
                  </button>
                );
              })}
            </div>
          )}

          {withFilters && (
            <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
              <label className="relative min-w-0 flex-1 lg:w-60 lg:flex-none">
                <span className="sr-only">{t(SEARCH_LABEL)}</span>
                <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-dim" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(SEARCH_LABEL)}
                  className="h-11 w-full rounded-full border border-line bg-ink ps-10 pe-4 text-fog outline-none transition-colors placeholder:text-dim focus:border-volt"
                />
              </label>
              <label className="shrink-0">
                <span className="sr-only">{lang === "ar" ? "ترتيب" : "Sort"}</span>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="h-11 rounded-full border border-line bg-ink px-4 text-fog outline-none transition-colors focus:border-volt"
                >
                  {SORTS.map((o) => <option key={o.key} value={o.key}>{t(o.label)}</option>)}
                </select>
              </label>
            </div>
          )}

          <p
            className={`numeral shrink-0 text-[0.78rem] tracking-wider text-dim ${
              withFilters ? "" : "ms-auto"
            }`}
          >
            {visible.length} {t(C.collection.count)}
          </p>
        </div>

        {withFilters && <PriceRange vehicles={vehicles} value={range} onChange={setRange} />}

        <p className="mt-4 text-[0.75rem] text-dim">{t(C.collection.note)}</p>

        <motion.ul
          layout
          className={`mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((vehicle) => (
              <motion.li
                key={vehicle.slug}
                layout
                initial={{ opacity: 0, scale: 0.96, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.42, ease: [0.32, 0.72, 0, 1] }}
              >
                <TiltShell>
                  <article className={`group relative h-full overflow-hidden border transition-all duration-500 ${variant === "related" ? "rounded-[16px] border-line bg-ink" : "rounded-[22px] border-line bg-ink hover:border-volt/60"}`}>
                    <Link
                      href={`/cars/${vehicle.slug}`}
                      className="flex h-full flex-col focus-visible:outline-none"
                    >
                      <div className={`relative overflow-hidden aspect-[4/3]`}>
                        <Image
                          src={vehicle.image}
                          alt={t(vehicle.alt)}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.07]"
                          loading="lazy"
                        />
                        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent`} />
                        <span className="absolute start-4 top-4 rounded-full border border-white/20 bg-black/60 px-3 py-1 text-[0.66rem] tracking-[0.16em] text-white/85 lg:backdrop-blur-sm">
                          {t(CATEGORY_LABELS[vehicle.category])}
                        </span>
                        <span
                          className="absolute bottom-0 start-0 h-0.5 w-0 transition-all duration-700 ease-out group-hover:w-full"
                          style={{ backgroundColor: vehicle.accent }}
                        />
                      </div>

                      <div className={`flex flex-1 flex-col p-5 lg:p-6 `}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="eyebrow text-mist">{vehicle.brand}</p>
                            <h3 className="mt-1.5 font-display text-lg font-semibold tracking-tight text-fog">
                              {vehicle.model}
                            </h3>
                          </div>
                          <span className="numeral text-[0.74rem] text-dim">
                            {t(C.collection.year)} {vehicle.year}
                          </span>
                        </div>

                        <p className="mt-3 text-[0.84rem] leading-relaxed text-mist">
                          {t(vehicle.tagline)}
                        </p>


                        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
                          <span className="numeral text-[0.9rem] text-fog">
                            {vehicle.price}
                            <span className="ms-1.5 text-[0.66rem] text-dim">
                              {lang === "ar" ? " تقديري" : " indicative"}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-volt">
                            {t(C.collection.view)}
                            <ArrowRight
                              className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                              strokeWidth={2.4}
                            />
                          </span>
                        </div>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(vehicle.slug)}
                      aria-pressed={favorites.has(vehicle.slug)}
                      aria-label={
                        favorites.has(vehicle.slug)
                          ? lang === "ar"
                            ? `إزالة ${vehicle.model} من المفضلة`
                            : `Remove ${vehicle.model} from saved cars`
                          : lang === "ar"
                            ? `إضافة ${vehicle.model} للمفضلة`
                            : `Save ${vehicle.model}`
                      }
                      className="absolute end-4 top-4 z-20 inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white shadow-lg lg:backdrop-blur-md transition-[background-color,color,transform] duration-300 hover:scale-105 hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Heart
                        className={`size-[1.1rem] transition-colors ${favorites.has(vehicle.slug) ? "fill-ember text-ember" : "text-white"}`}
                        strokeWidth={1.8}
                      />
                    </button>
                    {withFilters && (
                      <button
                        type="button"
                        onClick={() => toggleCompare(vehicle.slug)}
                        aria-pressed={compare.includes(vehicle.slug)}
                        aria-label={`${lang === "ar" ? "قارن" : "Compare"} ${vehicle.model}`}
                        className={`absolute end-4 top-[4.4rem] z-20 inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[0.7rem] font-semibold shadow-lg transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${compare.includes(vehicle.slug) ? "border-transparent bg-volt text-on-volt" : "border-white/20 bg-black/55 text-white hover:bg-black/80"}`}
                      >
                        {compare.includes(vehicle.slug) ? <Check className="size-3.5" strokeWidth={2.6} /> : <GitCompare className="size-3.5" strokeWidth={2} />}
                        {lang === "ar" ? "قارن" : "Compare"}
                      </button>
                    )}
                  </article>
                </TiltShell>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>

        {visible.length === 0 && (
          <p className="mt-10 rounded-2xl border border-dashed border-line p-8 text-center text-sm text-mist">
            {filter === "favorites"
              ? lang === "ar"
                ? "لم تحفظ أي سيارة بعد. اضغط على القلب لإضافتها إلى المفضلة."
                : "No saved cars yet. Tap a heart to add a car to your favorites."
              : t(C.collection.empty)}
          </p>
        )}
      </div>

      {barOn && (
        <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[75] mx-auto flex max-w-xl items-center gap-3 rounded-full border border-line bg-ink-2/95 py-2 ps-3 pe-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)]">
          <ul className="flex -space-x-2 rtl:space-x-reverse">
            {compared.map((v) => (
              <li key={v.slug} className="relative size-10 overflow-hidden rounded-full border-2 border-ink-2">
                <Image src={v.image} alt={v.model} fill sizes="40px" className="object-cover" />
              </li>
            ))}
          </ul>
          <p className="min-w-0 flex-1 truncate text-[0.82rem] text-mist">
            {compared.length < 2 ? (lang === "ar" ? "اختر سيارة أخرى للمقارنة" : "Pick one more to compare") : `${compared.length} ${lang === "ar" ? "سيارات جاهزة للمقارنة" : "cars ready to compare"}`}
          </p>
          <button type="button" onClick={() => setCompare([])} aria-label={lang === "ar" ? "مسح" : "Clear"} className="inline-flex size-9 items-center justify-center rounded-full text-mist transition-colors hover:text-fog">
            <X className="size-4" />
          </button>
          <button
            type="button"
            disabled={compared.length < 2}
            onClick={() => setCompareOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-volt px-5 text-[0.84rem] font-semibold text-on-volt transition-transform duration-300 hover:scale-[1.03] disabled:opacity-40"
          >
            <GitCompare className="size-4" />
            {lang === "ar" ? "قارن" : "Compare"}
          </button>
        </div>
      )}
      {compareOpen && compared.length >= 2 && (
        <CompareDrawer
          cars={compared}
          onClose={() => setCompareOpen(false)}
          onRemove={(slug) => {
            const next = compare.filter((x) => x !== slug);
            setCompare(next);
            if (next.length < 2) setCompareOpen(false);
          }}
        />
      )}
    </section>
    </MotionConfig>
  );
}
