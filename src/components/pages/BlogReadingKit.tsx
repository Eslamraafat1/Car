"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Link2, Share2 } from "lucide-react";
import type { BiStr } from "@/lib/content";
import { useLang } from "@/lib/i18n";
import { BLOG_CATEGORY_LABELS, type BlogPost } from "@/lib/blog";

const LEFT: BiStr = { ar: "دقائق متبقية", en: "min left" };
const SHARE: BiStr = { ar: "شارك المقال", en: "Share" };
const COPIED: BiStr = { ar: "تم النسخ", en: "Copied" };
const ON_PAGE: BiStr = { ar: "في هذا المقال", en: "On this page" };
const NEXT: BiStr = { ar: "المقال التالي", en: "Next article" };

/** Round "time left" indicator pinned to the corner: fills as the article is read. */
export function ReadingRing({ articleId, minutes }: { articleId: string; minutes: number }) {
  const { t } = useLang();
  const ringRef = useRef<SVGCircleElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const minRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const art = document.getElementById(articleId);
    if (!art) return;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const r = art.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.4 - r.top) / Math.max(1, total)));
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(150.8 * (1 - p));
      if (minRef.current) minRef.current.textContent = String(Math.max(0, Math.ceil(minutes * (1 - p))));
      if (wrapRef.current) wrapRef.current.dataset.on = r.top < window.innerHeight * 0.3 && r.bottom > window.innerHeight * 0.8 ? "true" : "false";
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [articleId, minutes]);

  return (
    <div ref={wrapRef} data-on="false" className="reading-ring pointer-events-none fixed bottom-[max(1.1rem,env(safe-area-inset-bottom))] start-4 z-[70] flex items-center gap-3 rounded-full border border-line bg-ink-2/95 py-2 ps-2 pe-4 shadow-[0_18px_44px_-18px_rgba(0,0,0,0.5)] sm:start-6" aria-hidden="true">
      <svg viewBox="0 0 56 56" className="size-11 -rotate-90">
        <circle cx="28" cy="28" r="24" fill="none" stroke="var(--c-line)" strokeWidth="4" />
        <circle ref={ringRef} cx="28" cy="28" r="24" fill="none" stroke="var(--c-volt)" strokeWidth="4" strokeLinecap="round" strokeDasharray="150.8" strokeDashoffset="150.8" />
      </svg>
      <p className="numeral text-[0.78rem] leading-tight text-mist">
        <span ref={minRef} className="block font-display text-lg font-semibold text-fog">{minutes}</span>
        {t(LEFT)}
      </p>
    </div>
  );
}

/** Sticky table of contents (large screens) that follows the section in view. */
export function TableOfContents({ headings }: { headings: { id: string; title: BiStr }[] }) {
  const { t } = useLang();
  const [active, setActive] = useState(headings[0]?.id);

  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.id)).filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;
  return (
    <nav aria-label={t(ON_PAGE)} className="sticky top-28 hidden self-start lg:block">
      <p className="eyebrow text-mist">{t(ON_PAGE)}</p>
      <ol className="mt-4 space-y-1 border-s border-line">
        {headings.map((h, i) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              className={`-ms-px block border-s-2 py-1.5 ps-4 text-[0.84rem] leading-snug transition-colors duration-300 ${active === h.id ? "border-volt font-medium text-fog" : "border-transparent text-mist hover:text-fog"}`}
            >
              <span className="numeral me-2 text-[0.7rem] text-dim">{String(i + 1).padStart(2, "0")}</span>
              {t(h.title)}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function ShareRow({ title }: { title: string }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };
  const share = () => {
    if (navigator.share) void navigator.share({ title, url: window.location.href }).catch(() => {});
    else void copy();
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="me-1 text-[0.78rem] text-dim">{t(SHARE)}</span>
      <button type="button" onClick={copy} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[0.8rem] font-medium text-fog transition-all duration-300 hover:border-volt hover:text-volt" aria-live="polite">
        {copied ? <Check className="size-4 text-volt" strokeWidth={2.6} /> : <Link2 className="size-4" />}
        {copied ? t(COPIED) : "Link"}
      </button>
      <button type="button" onClick={share} className="inline-flex size-10 items-center justify-center rounded-full border border-line text-fog transition-all duration-300 hover:border-volt hover:text-volt" aria-label={t(SHARE)}>
        <Share2 className="size-4" />
      </button>
    </div>
  );
}

/** Full-bleed "next article" door at the end of a post. */
export function NextPost({ post }: { post: BlogPost }) {
  const { t, lang } = useLang();
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  return (
    <section className="bg-ink" aria-label={t(NEXT)}>
      <Link href={`/blog/${post.slug}`} className="group relative block min-h-[20rem] overflow-hidden bg-[#070a08] text-white sm:min-h-[26rem]">
        <Image src={post.image} alt="" fill sizes="100vw" quality={65} loading="lazy" className="object-cover opacity-60 transition-[transform,opacity] duration-[1400ms] ease-out group-hover:scale-[1.06] group-hover:opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070a08] via-[#070a08]/40 to-[#070a08]/60" />
        <div className="relative mx-auto flex min-h-[20rem] w-full max-w-[1400px] flex-col justify-end px-4 pb-8 sm:min-h-[26rem] sm:px-6 lg:px-10 lg:pb-12">
          <p className="eyebrow" style={{ color: post.accent }}>{t(NEXT)} · {t(BLOG_CATEGORY_LABELS[post.category])}</p>
          <div className="mt-3 flex items-end justify-between gap-6">
            <p className="display max-w-3xl text-[clamp(1.7rem,4.6vw,3.6rem)]">{t(post.title)}</p>
            <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full border border-white/40 transition-all duration-500 group-hover:scale-110 group-hover:bg-white group-hover:text-[#070a08] sm:size-20">
              <Arrow className="size-6 sm:size-8" strokeWidth={1.6} />
            </span>
          </div>
        </div>
      </Link>
    </section>
  );
}

