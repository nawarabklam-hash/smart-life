"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, ImageOff } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { StateSwitch } from "@/components/admin/StateSwitch";
import { ApiError } from "@/lib/api/errors";
import { useSetBannerActive, useSortBanners } from "../hooks";
import { bannerHref, type AdminBanner } from "../schemas";

/** A banner in the list: its place, and what its link says (built on the server). */
export type BannerRow = AdminBanner & { name_ar: string; linkText: string; linkMissing: boolean };

/**
 * The home banners in their order (SRS §6.11): the desktop image, where it links to, on / off, and a
 * drag handle. The new order shows at once and is saved; if saving fails, the old order comes back.
 */
export function BannersList({ banners }: { banners: BannerRow[] }) {
  const t = useTranslations("Banners");
  const router = useRouter();
  const sort = useSortBanners();
  const [error, setError] = useState<string | undefined>();

  // A local copy, so a drop shows at once; it follows the server's list again after a refresh.
  const [items, setItems] = useState(banners);
  const [source, setSource] = useState(banners);
  if (source !== banners) {
    setSource(banners);
    setItems(banners);
  }

  function reorder(ids: number[]) {
    const before = items;
    setItems(ids.map((id) => items.find((b) => b.id === id)).filter((b) => b !== undefined));
    setError(undefined);
    sort.mutate(ids, {
      onError: (failure) => {
        setItems(before);
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("sortError"));
        if (apiError.status === 401) router.refresh();
      },
    });
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {error}
        </p>
      ) : null}
      <SortableList
        items={items}
        onReorder={reorder}
        className="divide-y overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
        itemClassName="flex items-stretch bg-card"
        renderItem={(banner, handle) => (
          <>
            {handle}
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 py-3 pe-3">
              <Link
                href={bannerHref(banner.id)}
                aria-label={t("edit", { name: banner.name_ar })}
                className="flex min-w-0 flex-1 basis-56 items-center gap-3 rounded-lg hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
              >
                <BannerThumb src={banner.images?.desktop_ar?.sm} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{banner.name_ar}</span>
                  <span className={banner.linkMissing ? "block truncate text-sm text-destructive" : "block truncate text-sm text-soft-foreground"}>
                    {banner.linkText}
                  </span>
                </span>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
              <ActiveSwitch banner={banner} />
            </div>
          </>
        )}
      />
    </div>
  );
}

function ActiveSwitch({ banner }: { banner: BannerRow }) {
  const t = useTranslations("Banners");
  const mutation = useSetBannerActive(banner.id);
  return (
    <StateSwitch
      checked={banner.is_active ?? true}
      label={t("activeLabel", { name: banner.name_ar })}
      onText={t("active")}
      offText={t("inactive")}
      errorText={t("activeError")}
      mutation={mutation}
    />
  );
}

/** The desktop image, wide like the banner itself, or a placeholder when it fails to load. */
function BannerThumb({ src }: { src: string | undefined }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className="flex h-12 w-28 shrink-0 items-center justify-center rounded-md bg-muted">
        <ImageOff className="size-5 text-muted-foreground" aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
      onError={() => setFailed(true)}
      className="h-12 w-28 shrink-0 rounded-md bg-muted object-cover"
    />
  );
}
