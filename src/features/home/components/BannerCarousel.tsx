"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { Banner } from "@/lib/api/types";
import { links, storePath } from "@/lib/links";
import { cn } from "@/lib/utils";

/** At most this many banners (owner's home spec). */
const MAX_BANNERS = 5;

/**
 * The home banners (owner's home spec), a plain CSS scroll-snap row, no slider library, no autoplay.
 * - Phones (owner, 2026-12-22): swiped with a finger (scroll snap), no arrows. Each slide is the
 *   row's full width with 16px inside on both sides, so the next banner never peeks; the picture
 *   whole at 16:9, never cropped. Dots under it: the current one wider and blue, a tap goes to it.
 * - Desktop: one banner across the container, 3:1, arrows on its sides and dots under it.
 * - One banner: no dots, no arrows.
 * The first banner's picture loads first (the page's largest paint), the rest lazily; each picture
 * has its phone and desktop files, and the browser takes only the one its screen needs. A banner with
 * a link is a link as a whole, with the contract's `alt`.
 */
export function BannerCarousel({ banners: all, siteUrl }: { banners: Banner[]; siteUrl: string }) {
  const t = useTranslations("Home");
  const banners = all.slice(0, MAX_BANNERS);
  const rowRef = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const many = banners.length > 1;

  // The banner most in view is the current one (dots, arrows).
  useEffect(() => {
    const row = rowRef.current;
    if (!row || !many) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            setCurrent(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root: row, threshold: 0.6 },
    );
    for (const item of row.children) observer.observe(item);
    return () => observer.disconnect();
  }, [many]);

  const show = (index: number) => {
    const item = rowRef.current?.children[index] as HTMLElement | undefined;
    // Scrolls the row only (never the page), in either direction.
    item?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  };

  return (
    <section aria-roledescription="carousel" aria-label={t("banners")}>
      <div className="relative">
        <ul
          ref={rowRef}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {banners.map((banner, index) => (
            <li
              key={banner.id}
              data-index={index}
              aria-roledescription="slide"
              aria-label={t("bannerN", { n: index + 1, total: banners.length })}
              className="w-full shrink-0 snap-center px-4 lg:px-0"
            >
              <BannerLink banner={banner} siteUrl={siteUrl}>
                <BannerPicture banner={banner} first={index === 0} />
              </BannerLink>
            </li>
          ))}
        </ul>
        {many ? (
          <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between max-lg:hidden">
            <ArrowButton
              label={t("previous")}
              hidden={current === 0}
              onClick={() => show(current - 1)}
            >
              <ChevronRight className="size-5 ltr:hidden" aria-hidden />
              <ChevronLeft className="size-5 rtl:hidden" aria-hidden />
            </ArrowButton>
            <ArrowButton
              label={t("next")}
              hidden={current === banners.length - 1}
              onClick={() => show(current + 1)}
            >
              <ChevronLeft className="size-5 ltr:hidden" aria-hidden />
              <ChevronRight className="size-5 rtl:hidden" aria-hidden />
            </ArrowButton>
          </div>
        ) : null}
      </div>
      {many ? (
        <div className="mt-3 flex justify-center gap-1.5">
          {banners.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => show(index)}
              aria-label={t("bannerN", { n: index + 1, total: banners.length })}
              aria-current={index === current ? "true" : undefined}
              className="grid size-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span
                className={cn(
                  "block h-1.5 rounded-full transition-all motion-reduce:transition-none",
                  index === current ? "w-4 bg-primary" : "w-1.5 bg-border",
                )}
              />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ArrowButton({
  label,
  hidden,
  onClick,
  children,
}: {
  label: string;
  hidden: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "pointer-events-auto grid size-10 place-items-center rounded-full bg-surface/90 text-fg shadow-header transition-opacity hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary dark:shadow-header-dark",
        hidden && "invisible opacity-0",
      )}
    >
      {children}
    </button>
  );
}

/**
 * The banner's target: a product, category or brand page, a free address, or nothing. A free address
 * inside the store (the best sellers, the offers) opens in the same tab, in the visitor's language.
 */
function BannerLink({
  banner,
  siteUrl,
  children,
}: {
  banner: Banner;
  siteUrl: string;
  children: ReactNode;
}) {
  const { link } = banner;
  const className =
    "block rounded-gallery focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:rounded-banner";
  const slug = link.slug ?? "";
  if (slug && link.type === "product")
    return (
      <Link href={links.product(slug)} className={className}>
        {children}
      </Link>
    );
  if (slug && link.type === "category")
    return (
      <Link href={links.category(slug)} className={className}>
        {children}
      </Link>
    );
  if (slug && link.type === "brand")
    return (
      <Link href={links.brand(slug)} className={className}>
        {children}
      </Link>
    );
  if (link.type === "url" && link.url) {
    const own = storePath(link.url, siteUrl);
    if (own)
      return (
        <Link href={own} className={className}>
          {children}
        </Link>
      );
    const external = /^https?:\/\//.test(link.url);
    return (
      <a
        href={link.url}
        className={className}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }
  return <div className={className}>{children}</div>;
}

/** Phone file (16:9) under 1024px, desktop file (3:1) above; three widths each. */
function BannerPicture({ banner, first }: { banner: Banner; first: boolean }) {
  const set = (image: Banner["image_mobile"]) =>
    `${image.sm} 320w, ${image.md} 800w, ${image.lg} 1600w`;
  return (
    // A <picture> (two files by screen width) is not something next/image covers.
    <picture>
      <source
        media="(min-width: 64rem)"
        srcSet={set(banner.image_desktop)}
        sizes="(min-width: 1280px) 1232px, 100vw"
      />
      <img
        src={banner.image_mobile.md}
        srcSet={set(banner.image_mobile)}
        sizes="calc(100vw - 2rem)"
        alt={banner.alt ?? ""}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
        decoding="async"
        className="aspect-video w-full rounded-gallery bg-surface-muted object-contain lg:aspect-3/1 lg:rounded-banner lg:object-cover"
      />
    </picture>
  );
}
