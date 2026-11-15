import Image from "next/image";

type EvayLogoProps = {
  /** `tagline` adds the "Electric Car" line under the wordmark. */
  variant?: "plain" | "tagline";
  /** `auto` follows the site theme; `dark` always uses the version made for dark backgrounds. */
  tone?: "auto" | "dark";
  /** Sizing — set a height (e.g. `h-9`); width follows the logo's 1400:592 ratio. */
  className?: string;
  priority?: boolean;
  alt?: string;
};

const SRC = {
  plain: { light: "/brand/evay-logo.webp", dark: "/brand/evay-logo-dark.webp" },
  tagline: { light: "/brand/evay-logo-tagline.webp", dark: "/brand/evay-logo-tagline-dark.webp" },
} as const;

const W = 1400;
const H = 592;

/**
 * The official EVAY logo (green car + bolt). Renders the light-surface artwork,
 * and swaps to the dark-surface artwork under `.dark` — or always, with `tone="dark"`.
 */
export default function EvayLogo({ variant = "plain", tone = "auto", className = "h-9", priority = false, alt = "EVAY" }: EvayLogoProps) {
  const src = SRC[variant];
  const base = `w-auto ${className}`;
  if (tone === "dark") {
    return <Image src={src.dark} alt={alt} width={W} height={H} priority={priority} sizes="(max-width: 640px) 160px, 240px" className={`${base} select-none`} />;
  }
  return (
    <>
      <Image src={src.light} alt={alt} width={W} height={H} priority={priority} sizes="(max-width: 640px) 160px, 240px" className={`${base} select-none dark:hidden`} />
      <Image src={src.dark} alt="" aria-hidden="true" width={W} height={H} priority={priority} sizes="(max-width: 640px) 160px, 240px" className={`${base} hidden select-none dark:block`} />
    </>
  );
}
